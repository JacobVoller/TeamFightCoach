/* Set 19 — Classical Jhin strategy (Comp C, Fast 9).
   Comp C from req/set19-strategy.md. Pivot tips are STRATEGY-only (never auto-switch).
   No scouting checkbox — pivots use dead-comp / opener signals. */
class Set19JhinStrategy extends StrategyBase implements Strategy {
  id = "jhin";
  name = "Classical Jhin";

  STAR3: string[] = [];
  BOARD_PRIO: string[] = ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"];
  FLEX: string[] = ["rell", "missfortune"]; // level-9 flex if Smeech missing
  ITEM_PRIO: string[] = ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio"];
  FRONT: string[] = ["thresh", "nasus", "ksante", "galio"];
  TANK_IDS: string[] = ["thresh", "nasus", "ksante", "galio"];
  CARRY_IDS: string[] = ["jhin"];
  EARLY_CARRY: string[] = ["katarina", "samira"]; // early Classical bodies / tempo

  traitIds(name: string): string[] {
    const setDef = findSet("set19");
    const row = setDef && (setDef.traits || []).filter((t) => t.name === name)[0];
    return row
      ? row
        .ids
        .slice()
      : [];
  }
  CLASSICAL: string[] = this.traitIds("Classical");
  ENCORE: string[] = this.traitIds("Encore");
  BODYGUARD: string[] = this.traitIds("Bodyguard");
  FRONTMAN: string[] = this.traitIds("Frontman");

  POS_FRONT: PosMap = { thresh: [0, 3], nasus: [0, 2], ksante: [0, 4], galio: [0, 1] };
  POS_STD: PosMap = Object.assign({
    jhin: [3, 6],
    mel: [3, 5],
    lucian: [3, 4],
    vladimir: [3, 3],
    smeech: [2, 5]
  }, this.POS_FRONT);

  TARGET_TRAITS: TargetTrait[] = [
    { name: "Classical", ids: this.CLASSICAL, need: 4 },
    { name: "Encore", ids: this.ENCORE, need: 2 },
    { name: "Bodyguard", ids: this.BODYGUARD, need: 2 },
    { name: "Frontman", ids: this.FRONTMAN, need: 2 }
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
      : set19JhinStrategy.saveLine(gold, cost);
  }
  rollUntilLine(unitName: string, floor: number, gold: number): string | null {

    return (gold > floor)
      ? (!(floor > 0))
        ? `ROLL for ${  unitName  }. Spend all gold`
        : `ROLL for ${  unitName  } until ${  floor  } gold`
      : set19JhinStrategy.saveLine(gold, floor);
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }
  hasLunarEmblem(_st: CoachState): boolean {
    return false;
  }

  classicalCount(owned: string[]): number {
    return set19JhinStrategy
      .CLASSICAL
      .filter((id) => owned.indexOf(id) >= 0)
      .length;
  }

  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    const n = set19JhinStrategy.classicalCount(owned);
    return (n >= 2 || owned.indexOf("jhin") >= 0 || owned.indexOf("thresh") >= 0)
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
      : (n >= 1 || owned.indexOf("jhin") >= 0)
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
  ionicOpener(st: CoachState): boolean {
    return (st
      .stars
      .annie || 0) >= 2 || (st
      .stars
      .shyvana || 0) > 0
      || worn(st, "shyvana")
        .filter((e) => e.kind === "item")
        .length >= 1;
  }

  pivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    if (ecl !== false)
      return null;

    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    return (!stageGe(stage, "3-2"))
      ? null
      : (set19JhinStrategy.ionicOpener(st))
      ? "PIVOT to Ionic Spark: Classical Jhin opener is dead (switch STRATEGY to Ionic Spark)"
      : (set19JhinStrategy.hyperpopOpener(st))
      ? "PIVOT to Hyperpop Reroll: Classical Jhin opener is dead (switch STRATEGY to Hyperpop Reroll)"
      : null;
  }

  traitCounts(owned: string[]): TraitCountRow[] {
    return set19JhinStrategy
      .TARGET_TRAITS
      .map((r) => {
      const n = r
        .ids
        .filter((id) => owned.indexOf(id) >= 0)
        .length;
      return { name: r.name, n: n, need: r.need, on: n >= r.need };
    });
  }

  boardPrefer(st: CoachState): string[] {
    const prefer = set19JhinStrategy
      .BOARD_PRIO
      .slice();

    if ((st
      .stars
      .smeech || 0) <= 0 && num(st.level, 3) >= 9) {
      set19JhinStrategy
        .FLEX
        .forEach((id) => {
        if (prefer.indexOf(id) < 0)
          prefer.push(id);
      });
    }

    return prefer;
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19JhinStrategy.BOARD_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id]);
  }
  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st)
      return out;

    const pool = ownedPlacedPool(st, st.placed || []);
    set19JhinStrategy
      .selectForBoard(pool, boardCap(st), set19JhinStrategy.boardPrefer(st))
      .forEach((p) => { out[p.id] = true; });
    return out;
  }
  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = set19JhinStrategy.suggestedBoardIds(st);
    return (!Object
      .keys(board)
      .length)
      ? (st.stars[id] || 0) > 0
      : !!board[id];
  }

  /** Vladimir unlock: exactly one unit on rows 0–1 when level ≥ 8 and Vladimir not owned. */
  vladimirUnlockLayout(st: CoachState | null | undefined): boolean {
    return (!st)
      ? false
      : num(st.level, 3) >= 8 && !(st
        .stars
        .vladimir > 0);
  }

  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const pool = st
      ? ownedPlacedPool(st, placed)
      : (placed || []).slice();
    const prefer = st
      ? set19JhinStrategy.boardPrefer(st)
      : set19JhinStrategy.BOARD_PRIO;
    const selected = st
      ? set19JhinStrategy.selectForBoard(pool, boardCap(st), prefer)
      : pool;
    const layout = set19JhinStrategy.POS_STD;
    const out: PlacedUnit[] = [];
    const used: Record<string, boolean> = {};
    function placeAt(p: PlacedUnit, pos: PosCoord | null | undefined): boolean {
      if (!pos || used[`${pos[0]},${pos[1]}`])
        return false;

      used[`${pos[0]},${pos[1]}`] = true;
      out.push(Object.assign({}, p, { pos: [pos[0], pos[1]] }));
      return true;
    }

    if (st && set19JhinStrategy.vladimirUnlockLayout(st)) {
      // Solo tank on row 0; everyone else on rows 2–3
      const hasThresh = selected.some((p) => p.id === "thresh");
      const hasNasus = selected.some((p) => p.id === "nasus");
      const soloId = hasThresh
        ? "thresh"
        : hasNasus
          ? "nasus"
          : (selected.filter((p) => set19JhinStrategy
            .FRONT
            .indexOf(p.id) >= 0)[0] || selected[0] || { id: "" }).id;
      const soloUnit = soloId
        ? selected.filter((p) => p.id === soloId)[0]
        : null;
      if (soloUnit)
        placeAt(soloUnit, [0, 3]);

      const rest = selected.filter((p) => !soloUnit || p.id !== soloUnit.id);
      rest.sort((a, b) => {
        let pa = prefer.indexOf(a.id);
        if (pa < 0)
          pa = BOARD_PRIO_NONE;

        let pb = prefer.indexOf(b.id);
        if (pb < 0)
          pb = BOARD_PRIO_NONE;

        return pa - pb;
      });
      rest.forEach((p) => {
        const ideal = layout[p.id];
        let row = 3;
        if (ideal && ideal[0] >= 2)
          row = ideal[0];

        if (p.id === "smeech")
          row = 2;

        if (placeAt(p, ideal && ideal[0] >= 2
          ? ideal
          : [row, ideal
            ? ideal[1]
            : 3]))
          return;

        const empty = firstEmpty(out, [row, 3]);
        if (empty && empty[0] >= 2)
          placeAt(p, empty);
        else {
          const back = firstEmpty(out, [3, 3]);
          if (back)
            placeAt(p, back);
        }
      });
      return out;
    }

    const frontSelected = selected.filter((p) => set19JhinStrategy
      .FRONT
      .indexOf(p.id) >= 0);
    frontSelected.sort((a, b) => {
      const ca = (set19JhinStrategy.POS_FRONT[a.id] && set19JhinStrategy.POS_FRONT[a.id][1]) || 3;
      const cb = (set19JhinStrategy.POS_FRONT[b.id] && set19JhinStrategy.POS_FRONT[b.id][1]) || 3;
      return ca - cb;
    });
    const frontCols = colsCentered(frontSelected.length);
    const frontColById: Record<string, number> = {};
    frontSelected.forEach((p, i) => { frontColById[p.id] = frontCols[i]; });
    const order = selected
      .slice()
      .sort((a, b) => {
      let pa = prefer.indexOf(a.id);
      if (pa < 0)
        pa = BOARD_PRIO_NONE;

      let pb = prefer.indexOf(b.id);
      if (pb < 0)
        pb = BOARD_PRIO_NONE;

      return pa - pb;
    });
    order.forEach((p) => {
      const ideal = layout[p.id];

      if (set19JhinStrategy
        .FRONT
        .indexOf(p.id) >= 0 && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]]))
          return;
      }

      // Smeech: Slayer — pack off the Jhin corner, not row 0

      if (p.id === "smeech") {
        if (ideal && ideal[0] !== 0 && placeAt(p, ideal))
          return;

        const empty = firstEmpty(out, [2, 5]) || firstEmpty(out, [3, 2]);

        if (empty && empty[0] !== 0) { placeAt(p, empty); return; }

      }

      if (ideal && placeAt(p, ideal))
        return;

      let row = set19JhinStrategy
        .FRONT
        .indexOf(p.id) >= 0
        ? 0
        : 3;
      if (ideal)
        row = ideal[0];

      if (set19JhinStrategy
        .FRONT
        .indexOf(p.id) >= 0)
        row = 0;

      if (set19JhinStrategy
        .CARRY_IDS
        .indexOf(p.id) >= 0 || p.id === "mel" || p.id === "lucian" || p.id === "vladimir") {
        if (row === 0)
          row = 3;
      }

      let empty = firstEmpty(out, ideal || [row, 3]);

      if (empty) {

        if (set19JhinStrategy
          .FRONT
          .indexOf(p.id) >= 0 && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        if ((set19JhinStrategy
          .CARRY_IDS
          .indexOf(p.id) >= 0 || p.id === "mel" || p.id === "vladimir") && empty[0] === 0) {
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
      set19JhinStrategy
        .suggestPositions(placed, st)
        .forEach((p) => { idealById[p.id] = p; });

      if (set19JhinStrategy.vladimirUnlockLayout(st)) {
        notes.push("Vladimir unlock: only 1 champion in the two front rows this combat — restore the full front wall after");
      }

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

    ["jhin", "mel", "lucian", "vladimir"].forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] === 0) {
        notes.push(`MOVE ${UNIT[id].name} to the back row`);
        bad[id] = true;
      }

    });

    if (!(typeof st === "object" && st && set19JhinStrategy.vladimirUnlockLayout(st))) {
      set19JhinStrategy
        .FRONT
        .forEach((id) => {
        const p = byId[id];

        if (p && p.pos[0] !== 0 && !bad[id]) {
          notes.push(`MOVE ${UNIT[id].name} to the front row`);
          bad[id] = true;
        }

      });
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

    const inRank = set19JhinStrategy.itemRank(uid, incomingId);
    if (inRank >= ITEM_RANK_NONE)
      return null;

    let worst: string | null = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId)
        return null;

      const r = set19JhinStrategy.itemRank(uid, iid);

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

    const want = it.id === "tg"
      ? set19JhinStrategy.CARRY_IDS
      : it.role === "SPECIAL"
        ? set19JhinStrategy.ITEM_PRIO
        : it.role === "TANK"
          ? set19JhinStrategy.TANK_IDS
          : set19JhinStrategy
            .CARRY_IDS
            .concat(["mel", "vladimir"]);
    function ok(id: string): boolean {
      if (id === fromId || !(st.stars[id] > 0) || !set19JhinStrategy.onSuggestedBoard(st, id) || claimed[id])
        return false;

      if (want.indexOf(id) < 0 && set19JhinStrategy
        .ITEM_PRIO
        .indexOf(id) < 0)
        return false;

      // Mel only after Jhin is full (leftover AP)

      if (id === "mel" || id === "vladimir") {
        if (it.role === "TANK")
          return false;

        const jhinFull = (st
          .stars
          .jhin || 0) > 0 && freeSlots(st, "jhin") <= 0;
        if (!jhinFull && id === "mel")
          return false;

        if (!jhinFull && id === "vladimir")
          return false;
      }

      if (it.role === "CARRY" && set19JhinStrategy
        .TANK_IDS
        .indexOf(id) >= 0)
        return false;

      if (it.role === "TANK" && set19JhinStrategy
        .CARRY_IDS
        .indexOf(id) >= 0)
        return false;

      if (holdsTg(st, id))
        return false;

      if (it.id === "tg")
        return freeSlots(st, id) >= 3;

      const _cb47 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      return (_cb47)
        ? false
        : freeSlots(st, id) > 0;
    }
    // Jhin first for LW/IE/DB
    if ((st
      .stars
      .jhin || 0) > 0 && ok("jhin") && UNIT
      .jhin
      .ranked
      .indexOf(it.id) >= 0)
      return "jhin";

    if (it.role === "TANK" && (st
      .stars
      .thresh || 0) > 0 && ok("thresh"))
      return "thresh";

    const ranked = set19JhinStrategy.ITEM_PRIO.filter((id) => ok(id) && UNIT[id]
      .ranked
      .indexOf(it.id) >= 0)[0];
    if (ranked)
      return ranked;

    const roleHit = want.filter(ok)[0];
    return (roleHit)
      ? roleHit
      : set19JhinStrategy.ITEM_PRIO.filter(ok)[0] || null;
  }
  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    const dest = set19JhinStrategy.itemDest(it, fromId, st, eclipse, claimed);
    if (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest))
      return dest;

    if (it.emblem)
      return null;

    for (let i = 0; i < set19JhinStrategy
      .ITEM_PRIO
      .length; i++) {
      const id = set19JhinStrategy.ITEM_PRIO[i];
      if (id === fromId)
        continue;

      if (claimed[id])
        continue;

      if (!(st.stars[id] > 0))
        continue;

      if (!set19JhinStrategy.onSuggestedBoard(st, id))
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
  bestHolder(compId: string, st: CoachState, _eclipse: EclipsePlan, slots: SlotMap | null | undefined): string | null {
    function holdsComp(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    const keepParked = (st.comps[compId] || 0) <= 0;
    function open(uid: string): boolean {
      return (!(st.stars[uid] > 0))
        ? false
        : (!set19JhinStrategy.onSuggestedBoard(st, uid))
        ? false
        : (holdsTg(st, uid))
        ? false
        : (holdsComp(uid))
        ? false
        : (slots)
        ? (slots[uid] || 0) > 0
        : freeSlots(st, uid) > 0;
    }
    const matches: RankMatch[] = [];
    set19JhinStrategy
      .ITEM_PRIO
      .forEach((uid) => {
      const ranked = UNIT[uid].ranked;
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it || it.emblem)
          continue;

        if (it.a !== compId && it.b !== compId)
          continue;

        const _cb48 = worn(st, uid).some((e) => e.kind === "item" && e.id === it.id);
        if (_cb48)
          continue;

        matches.push({ uid: uid, owned: (st.stars[uid] || 0) > 0, rank: j });
        break;
      }
    });
    matches.sort((a, b) => a.rank - b.rank);

    if (keepParked) {
      const parked = matches.filter((m) => m.owned && holdsComp(m.uid) && set19JhinStrategy.onSuggestedBoard(st, m.uid) && !holdsTg(st, m.uid))[0];
      if (parked)
        return parked.uid;
    }

    if (!matches.length) {
      const carryish: Record<string, number> = { sword: 1, bow: 1, rod: 1, gloves: 1, tear: 1 };
      const prefer = carryish[compId]
        ? set19JhinStrategy.CARRY_IDS
        : set19JhinStrategy.TANK_IDS;
      return prefer.filter((id) => open(id))[0] || set19JhinStrategy.ITEM_PRIO.filter(open)[0] || null;
    }

    const ownedOpen = matches.filter((m) => m.owned && open(m.uid))[0];
    if (ownedOpen)
      return ownedOpen.uid;

    const anyOpen = matches.filter((m) => open(m.uid))[0];
    return (anyOpen)
      ? anyOpen.uid
      : set19JhinStrategy.ITEM_PRIO.filter(open)[0] || null;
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
    const ecl = set19JhinStrategy.eclipsePlan(owned, st
      .comps
      .spatula, st
      .comps
      .tear, stage, false);
    const traits = set19JhinStrategy.traitCounts(owned);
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
    const classicalN = set19JhinStrategy.classicalCount(owned);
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
        : set19JhinStrategy.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    }
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean);
      if (lobby)
        body = body.filter((line) => String(line).indexOf("SAVE ") !== 0);

      const hpLine = hpPressure();
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      const tip = set19JhinStrategy.pivotReason(st, ecl);

      if (tip) {
        if (body.length)
          body.splice(1, 0, tip);
        else
          body.push(tip);
      }

      const r = lobby
        ? [lobby].concat(body)
        : body;
      return { action: action, reasons: r.slice(0, lobby || hpLine
        ? 5
        : 4), eclipse: ecl, traits: traits };
    }
    const reasons: Array<string | null> = [];

    if (ecl === false) {
      reasons.push("STRATEGY: Classical Jhin opener is dead — switch to Ionic Spark or Hyperpop Reroll if you hold that opener");

      if (level < 7) {
        reasons.unshift(set19JhinStrategy.buyXpLine(st, Math.min(7, level + 1), { spendAll: allIn || bleed }) || "BUY XP");
        return pack("LEVEL", reasons);
      }

      return pack("PIVOT", reasons);
    }

    // Classical by 2-5 for Thresh clock

    if (classicalN < 2 && !stageGe(stage, "3-1")) {
      // PROVISIONAL: Thresh Captivated ~275 seconds
      reasons.push("STRATEGY: Play 2 Classical ASAP (Katarina / Nasus) — need Classical active by 2-5 for a realistic Thresh unlock by 4-2");
    } else if (classicalN < 2 && stageGe(stage, "2-5") && !stageGe(stage, "4-1")) {
      reasons.push("STRATEGY: Classical still off — buy Katarina / Nasus / Renata / Samira so Thresh can open");
    }

    if (level >= 7) {
      reasons.push("STRATEGY: Unlock reminders — Renata (items on Classical/Choreographer; in-game text wins); Galio at 7 (Bodyguard/Juggernaut/Frontman quest; in-game text wins)");
    }

    if (level >= 8 && !(st
      .stars
      .vladimir > 0)) {
      reasons.push("STRATEGY: Vladimir unlock — one unit in the front two rows for one combat you can lose, then restore the wall");
    }

    if (level >= 9 && !(st
      .stars
      .smeech > 0)) {
      reasons.push("STRATEGY: At 9, field a Hitmaker (Lucian or Miss Fortune) for one combat if Smeech is locked, then swap to Smeech — trust in-game text");
    }

    if (stageGe(stage, "3-2")) {
      reasons.push("STRATEGY: Augments named on pages — Immortalized in Theater, Good FOURtune, Classical Circlet; Knowledge Download / II as +1 conditions");
      reasons.push("STRATEGY: Rageblade is not ideal on Jhin but playable early for tempo — prefer LW / IE / DB");
    }

    // Level 4 at 2-1

    if (level < 4) {

      if (stageGe(stage, "2-1") || allIn || bleed) {
        const cost4 = goldToBuyXp(xpToReach(level, st.xp, 4, !!st.cheapLevels));

        if (gold >= cost4 || bleed || allIn) {
          reasons.unshift(set19JhinStrategy.buyXpLine(st, 4, { spendAll: allIn || bleed }) || "BUY XP to level 4");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19JhinStrategy.buyXpLine(st, 4) || "BUY XP to level 4");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    if (level < 5) {

      if (stageGe(stage, "2-5") || allIn || bleed) {
        const cost5 = goldToBuyXp(xpToReach(level, st.xp, 5, !!st.cheapLevels));

        if (gold >= cost5 || bleed || allIn) {
          reasons.unshift(set19JhinStrategy.buyXpLine(st, 5, { spendAll: allIn || bleed }) || "BUY XP to level 5");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19JhinStrategy.buyXpLine(st, 5) || "BUY XP to level 5");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    if (level < 6) {

      if (stageGe(stage, "3-2") || allIn || bleed) {
        const cost6 = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));

        if (gold >= cost6 || bleed || allIn) {
          reasons.unshift(set19JhinStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed }) || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19JhinStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 7 at 3-7 — stabilize, stay 20g+

    if (level < 7) {

      if (stageGe(stage, "3-7") || allIn || bleed) {
        const cost7 = goldToBuyXp(xpToReach(level, st.xp, 7, !!st.cheapLevels));

        const tightGold7 = !allIn && !bleed && !noInterest;

        if (tightGold7 && gold - cost7 < GOLD_SAVE_LOW && gold < cost7 + GOLD_SAVE_LOW) {
          reasons.unshift("Stabilize — stay above 20 gold until ready to level");
          reasons.unshift(interestSave(gold) || set19JhinStrategy.saveLine(gold, GOLD_SAVE_LOW));
          return pack("HOLD", reasons);
        }

        if (gold >= cost7 || bleed || allIn) {
          reasons.unshift(set19JhinStrategy.buyXpLine(st, 7, { spendAll: allIn || bleed }) || "BUY XP to level 7");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19JhinStrategy.buyXpLine(st, 7) || "BUY XP to level 7");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 8 at 4-2 — stabilize, stay 20g+

    if (level < 8) {

      if (stageGe(stage, "4-2") || allIn || bleed) {
        const cost8 = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));

        const tightGold8 = !allIn && !bleed && !noInterest;

        if (tightGold8 && gold < cost8 && gold < GOLD_SAVE_LOW) {
          reasons.unshift(set19JhinStrategy.saveLine(gold, GOLD_SAVE_LOW));
          return pack("HOLD", reasons);
        }

        if (gold >= cost8 || bleed || allIn) {
          reasons.unshift(set19JhinStrategy.buyXpLine(st, 8, { spendAll: allIn || bleed }) || "BUY XP to level 8");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19JhinStrategy.buyXpLine(st, 8) || "BUY XP to level 8");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 8: if stable 2★ itemized 4-cost → save for 9; if low HP without upgrades → roll (not below 10g unless weak)

    if (level === 8) {
      const jhin2 = (st
        .stars
        .jhin || 0) >= 2;
      const jhinItems = worn(st, "jhin")
        .filter((e) => e.kind === "item")
        .length;
      const stable = jhin2 && jhinItems >= 2;
      const cost9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

      if ((bleed || (!stable && hp < HP_LATE_CUT)) && gold > 10) {
        reasons.unshift(set19JhinStrategy.rollUntilLine("2-star 4-costs", allIn
          ? 0
          : 10, gold));
        return pack("ROLL", reasons);
      }

      if (gold >= cost9 || allIn || bleed) {
        reasons.unshift(set19JhinStrategy.buyXpLine(st, 9, { spendAll: allIn || bleed }) || "BUY XP to level 9");
        return pack("LEVEL", reasons);
      }

      reasons.unshift(set19JhinStrategy.buyXpLine(st, 9) || "BUY XP to level 9");
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    // Level 9+: roll for 2★ Jhin / Thresh / Vladimir

    if (allIn && gold > 0) {
      reasons.unshift("ROLL. Spend all gold");
      return pack("ROLL", reasons);
    }

    const need2 = ["jhin", "thresh", "vladimir"].filter((id) => (st.stars[id] || 0) > 0 && (st.stars[id] || 0) < 2)[0];

    if (need2 && gold > 10) {
      reasons.unshift(set19JhinStrategy.rollUntilLine(`${UNIT[need2].name} 2`, 10, gold));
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
    const prio = set19JhinStrategy.ITEM_PRIO;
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

      if (!set19JhinStrategy.onSuggestedBoard(st, uid) && (st.stars[uid] || 0) > 0)
        return false;

      if (already(uid, item.id))
        return false;

      if (!item.a || !item.b)
        return false;

      if (item.emblem)
        return false;

      // Skip Mel BiS crafts as published core — only leftover AP after Jhin full
      if (uid === "mel" && (st
        .stars
        .jhin || 0) > 0 && freeSlots(st, "jhin") > 0)
        return false;

      if (item.role === "CARRY" && set19JhinStrategy
        .TANK_IDS
        .indexOf(uid) >= 0)
        return false;

      if (item.role === "TANK" && set19JhinStrategy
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
        offId = set19JhinStrategy.upgradeOff(st, uid, item.id);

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
      return (st.stars[id] || 0) > 0 && set19JhinStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0 && !holdsTg(st, id);
    }
    function tactHolder(): string | null {
      return prio.find((id) => (st.stars[id] || 0) > 0 && set19JhinStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0) || null;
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
    // Jhin first, then Thresh — skip inventing Mel core
    ["jhin", "thresh"].forEach((uid) => {
      if (!(st.stars[uid] > 0))
        return;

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
    prio.forEach((uid) => {
      if (uid === "jhin" || uid === "thresh" || uid === "mel")
        return;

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
    // Mel leftover AP only after Jhin full

    const melReady = (st
      .stars
      .mel || 0) > 0 && (st
      .stars
      .jhin || 0) > 0;

    if (melReady && freeSlots(st, "jhin") <= 0) {
      UNIT
        .mel
        .ranked
        .forEach((iid) => {
        if (!ITEM[iid] || ITEM[iid].emblem)
          return;

        give("mel", ITEM[iid], `Leftover for Mel`);
      });
    }

    let progressed = true;
    while (progressed) {
      progressed = false;
      for (let i = 0; i < prio.length; i++) {
        const uid = prio[i];
        if (!(st.stars[uid] > 0) || (slots[uid] || 0) <= 0)
          continue;

        if (uid === "mel" && freeSlots(st, "jhin") > 0 && (st
          .stars
          .jhin || 0) > 0)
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

      const preferTank = prio.find((id) => holdsOpen(id) && set19JhinStrategy
        .TANK_IDS
        .indexOf(id) >= 0);
      const preferCarry = prio.find((id) => holdsOpen(id) && set19JhinStrategy
        .CARRY_IDS
        .indexOf(id) >= 0);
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
    function addPlace(compId: string, unitId: string | null | undefined, why: string, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId])
        return;

      if (!(st.stars[unitId] > 0) || !set19JhinStrategy.onSuggestedBoard(st, unitId))
        return;

      if ((slots[unitId] || 0) <= 0 || holdsTg(st, unitId))
        return;

      const _cb49 = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      if (_cb49)
        return;

      const _cb50 = places.some((p) => p.comp === compId);
      if (_cb50)
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    COMP8
      .concat(["spatula", "pan"])
      .forEach((c) => {
      if (!(pool[c] > 0))
        return;

      addPlace(c, set19JhinStrategy.bestHolder(c, st, null, slots), "");
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp")
        return;

      addPlace(eq.id, set19JhinStrategy.bestHolder(eq.id, st, null, slots), "", i);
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
        UNIT[uid]
          .ranked
          .forEach((iid) => {
          if (picks.length >= 3)
            return;

          const it = ITEM[iid];
          if (!it || it.emblem)
            return;

          const _cb51 = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
          if (_cb51)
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
    const r = set19JhinStrategy.itemRank(uid, iid);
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

      const _cb52 = worn(st, unitId).some((e) => e.kind === "item" && e.id === it.id);
      if (_cb52)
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
      const r = set19JhinStrategy.rankedWhy(unitId, item.id);
      if (r)
        return r;
    }

    return "";
  }
  placeItemWhy(it: ItemDef, dest: string | null, _st: CoachState): string {
    if (!it || !dest || !UNIT[dest])
      return "";

    const ranked = set19JhinStrategy.rankedWhy(dest, it.id);
    return (ranked)
      ? ranked
      : (it.id === "tg")
      ? "empty carry for TG"
      : (it.role === "SPECIAL")
      ? "+1 board slot"
      : (it.role === "TANK" && set19JhinStrategy
      .TANK_IDS
      .indexOf(dest) >= 0)
      ? "primary tank"
      : (it.role === "CARRY" && set19JhinStrategy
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

    const ranked = set19JhinStrategy.rankedWhy(destId, it.id);
    return (ranked)
      ? ranked
      : (it.role === "TANK" && set19JhinStrategy
      .CARRY_IDS
      .indexOf(fromId) >= 0)
      ? "tank item off carry"
      : (it.role === "CARRY" && set19JhinStrategy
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
    const dest = set19JhinStrategy.relocateDest(st, it, uid, eclipse, {});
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

        const dest = set19JhinStrategy.itemDest(it, u.id, st, eclipse, claimed);
        if (!dest || dest === u.id)
          return;

        const destWrongRole = (it.role === "CARRY" && set19JhinStrategy
          .TANK_IDS
          .indexOf(dest) >= 0)
          || (it.role === "TANK" && set19JhinStrategy
            .CARRY_IDS
            .indexOf(dest) >= 0);
        if (destWrongRole)
          return;

        const destRank = set19JhinStrategy.itemRank(dest, it.id);
        const curRank = set19JhinStrategy.itemRank(u.id, it.id);
        const betterRank = destRank < curRank;
        const wrongRole = (it.role === "CARRY" && set19JhinStrategy
          .TANK_IDS
          .indexOf(u.id) >= 0)
          || (it.role === "TANK" && set19JhinStrategy
            .CARRY_IDS
            .indexOf(u.id) >= 0);
        const prioOrder = set19JhinStrategy.ITEM_PRIO;
        const betterPrio = destRank === curRank && prioOrder.indexOf(dest) >= 0
          && (prioOrder.indexOf(u.id) < 0 || prioOrder.indexOf(dest) < prioOrder.indexOf(u.id));
        if (!betterRank && !wrongRole && !betterPrio)
          return;

        const why = set19JhinStrategy.moveItemWhy(it, u.id, dest);
        const off = set19JhinStrategy.upgradeOff(st, dest, it.id);

        if (freeSlots(st, dest) <= 0 || holdsTg(st, dest)) {
          if (!off)
            return;

          notes.push({
            text: `${set19JhinStrategy.swapOffClause(st, dest, off, eclipse)}. MOVE ${it.name} off ${u.name} onto ${UNIT[dest].name}`,
            why: why,
            move: { kind: "steps", steps: [
              { kind: "item", from: dest, to: set19JhinStrategy.relocateDest(st, ITEM[off], dest, eclipse, claimed), item: off },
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
        || /^MOVE .+ to row \d/.test(t) || /^Vladimir unlock/i.test(t))
        ? "board"
        : (/^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t)
        || /^SWAP .+ off /.test(t) || /^REMOVE /.test(t))
        ? "items"
        : (craft != null || place || /^COMBINE\b/.test(t) || /^PLACE\b/.test(t))
        ? "craft"
        : (/^BUILD\b/.test(t) || /^STRATEGY:/i.test(t) || /^PIVOT to /i.test(t))
        ? "later"
        : (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t) || /^Play the board/i.test(t) || /^Stabilize/i.test(t))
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
      buckets[classify(text, craft, place)].push({
        text: text, craft: craft == null
          ? null
          : craft, place: place || null, move: move || null, why: why
          ? String(why).trim()
          : null
      });
    }
    function craftText(b: BuildRow): string {
      const swap = b.off
        ? set19JhinStrategy.swapOffClause(st, b.unit, b.off, focus.eclipse)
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
      if (!b.have || !set19JhinStrategy.onSuggestedBoard(st, b.unit))
        return;

      add(craftText(b), i, null, null, set19JhinStrategy.combineWhy(b.note, b.item, b.unit));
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

      if (!set19JhinStrategy.onSuggestedBoard(st, p.unit))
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
      const _cb53 = worn(st, p.unit).some((e) => e.kind === "comp" && e.id === p.comp);
      if (_cb53)
        return;

      add(`PLACE ${full} on ${UNIT[p.unit].name}`, null, place, null, set19JhinStrategy.placeCompWhy(p.comp, p.unit, p.why, st));
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item")
        return;

      const it = ITEM[eq.id];
      if (!it)
        return;

      const dest = set19JhinStrategy.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || !(st.stars[dest] > 0) || !set19JhinStrategy.onSuggestedBoard(st, dest))
        return;

      if (holdsTg(virt, dest))
        return;

      if (it.id === "tg"
        ? freeSlots(virt, dest) < 3
        : freeSlots(virt, dest) <= 0)
        return;

      add(`PLACE ${it.name} on ${UNIT[dest].name}`, null, { loot: i, unit: dest }, null, set19JhinStrategy.placeItemWhy(it, dest, st));
      reserveSlot(dest, { kind: "item", id: it.id });
    });
    if (built.pickLine)
      add(built.pickLine, null);

    (mistakes || []).forEach((raw) => { add(noteText(raw), null, null, noteMove(raw), noteWhy(raw)); });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets
      .hp
      .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }
}
const set19JhinStrategy = new Set19JhinStrategy();

registerStrategy("set19", {
  id: "jhin",
  name: "Classical Jhin",
  rankOrder: set19JhinStrategy.BOARD_PRIO,
  itemPrio: set19JhinStrategy.ITEM_PRIO,
  star3: set19JhinStrategy.STAR3,
  front: set19JhinStrategy.FRONT,
  tankIds: set19JhinStrategy.TANK_IDS,
  carryIds: set19JhinStrategy.CARRY_IDS,
  posFront: set19JhinStrategy.POS_FRONT,
  posStd: set19JhinStrategy.POS_STD,
  targetTraits: set19JhinStrategy.TARGET_TRAITS,
  decide: set19JhinStrategy.decide,
  suggestBuilds: set19JhinStrategy.suggestBuilds,
  placementNotes: set19JhinStrategy.placementNotes,
  itemNotes: set19JhinStrategy.itemNotes,
  suggestedActions: set19JhinStrategy.suggestedActions,
  suggestPositions: set19JhinStrategy.suggestPositions,
  eclipsePlan: set19JhinStrategy.eclipsePlan,
  hasLunarEmblem: set19JhinStrategy.hasLunarEmblem,
  relocateDest: set19JhinStrategy.relocateDest,
  itemDest: set19JhinStrategy.itemDest,
  saveLine: set19JhinStrategy.saveLine,
  buyXpLine: set19JhinStrategy.buyXpLine
});
