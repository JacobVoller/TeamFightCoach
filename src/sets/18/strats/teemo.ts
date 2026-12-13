/* Set 18 — Teemo Reroll strategy (manual backup off Eclipse).
   Load after eclipse.js so Eclipse stays strategies[0]. */
class TeemoStrategy extends StrategyBase implements Strategy {
  id = "teemo";
  name = "Teemo Reroll";

  STAR3: string[] = ["teemo18", "alistar", "leblanc"];
  CORE3: string[] = ["teemo18", "alistar"];
  BOARD_PRIO: string[] = ["teemo18", "alistar", "leblanc", "kobuko18", "veigar", "hecarim", "morgana", "sentinel", "kogmaw", "rammus"];
  ITEM_PRIO: string[] = ["teemo18", "alistar", "leblanc", "morgana", "kobuko18", "sentinel", "hecarim", "rammus", "veigar"];
  FRONT: string[] = ["rammus", "kobuko18", "alistar", "hecarim", "sentinel"];
  TANK_IDS: string[] = ["alistar", "kobuko18", "hecarim", "sentinel", "rammus"];
  CARRY_IDS: string[] = ["teemo18", "leblanc"];
  UTILITY_IDS: string[] = ["morgana"];
  EARLY_AP: string[] = ["veigar"];
  BACK_IDS: string[] = ["teemo18", "leblanc", "morgana", "veigar", "kogmaw"];

  POS_FRONT: PosMap = { rammus: [0, 1], kobuko18: [0, 2], alistar: [0, 3], hecarim: [0, 4], sentinel: [0, 5] };
  POS_STD: PosMap = Object.assign({ teemo18: [3, 6], leblanc: [3, 5], morgana: [3, 4], veigar: [3, 3], kogmaw: [3, 2] }, this.POS_FRONT);

  /** TFT Flow / Analytics — text-only augment notes at 2-1, 3-2, 4-2. */
  augmentNotes: string[] = [
    "KEEP Patience Is A Virtue / Radiant Gargoyle / Radiant Warmog when offered — they raise this comp's tier",
    "KEEP Completed Item Anvil, Item Forge, and 2 Cost Start encounters — prefer reroll and item augments"
  ];

  /* Components to favor in Pick: order (TFT Codex). */
  PICK_ORDER: string[] = ["belt", "vest", "cloak", "gloves", "sword", "rod", "tear"];

  traitIds(name: string): string[] {
    const setDef = findSet("set18");
    const row = setDef && (setDef.traits || []).filter((t) => t.name === name)[0];
    return row
      ? row
        .ids
        .slice()
      : [];
  }

  TARGET_TRAITS: TargetTrait[] = [
    { name: "Sprykin", ids: this.traitIds("Sprykin"), need: 3 },
    { name: "Invoker", ids: this.traitIds("Invoker"), need: 3 },
    { name: "Elderwood", ids: this.traitIds("Elderwood"), need: 3 },
    { name: "Brawler", ids: this.traitIds("Brawler"), need: 2 },
    { name: "Spellweaver", ids: this.traitIds("Spellweaver"), need: 2 },
    { name: "Vanguard", ids: this.traitIds("Vanguard"), need: 2 }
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
      : teemoStrategy.saveLine(gold, cost);
  }

  rollUntilLine(unitName: string, floor: number, gold: number): string | null {

    return (gold > floor)
      ? (!(floor > 0))
        ? `ROLL for ${  unitName  }. Spend all gold`
        : `ROLL for ${  unitName  } until ${  floor  } gold`
      : teemoStrategy.saveLine(gold, floor);
  }

  extrasOf(st: CoachState, id: string): number {
    const n = Math.floor(Number((st.extras || {})[id]));
    return Number.isFinite(n) && n > 0
      ? Math.min(5, n)
      : 0;
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }

  hasLunarEmblem(_st: CoachState): boolean {
    return false;
  }

  emblemBonus(st: CoachState): TraitBonus {
    const extra: TraitBonus = {};
    activeUnits().forEach((u) => {
      if (!teemoStrategy.onBoard(st, u.id))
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

  /** Commit flag: true with Teemo/Alistar; null before 4-1 without them; false at/after 4-1 without. */
  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    return (owned.indexOf("teemo18") >= 0 || owned.indexOf("alistar") >= 0)
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
      : false;
  }

  traitCounts(owned: string[], extra?: TraitBonus | null | undefined): TraitCountRow[] {
    extra = extra || {};
    const known: Record<string, boolean> = {};
    const out = teemoStrategy
      .TARGET_TRAITS
      .map((r) => {
      known[r.name] = true;
      const n = r
        .ids
        .filter((id) => owned.indexOf(id) >= 0)
        .length + (extra[r.name] || 0);
      return { name: r.name, n: n, need: r.need, on: n >= r.need };
    });
    Object
      .keys(extra)
      .forEach((name) => {
      if (known[name] || !extra[name])
        return;

      out.push({ name: name, n: extra[name], need: 0, on: false });
    });
    return out;
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || teemoStrategy.BOARD_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id]);
  }

  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st)
      return out;

    const pool = ownedPlacedPool(st, st.placed || []);
    teemoStrategy
      .selectForBoard(pool, boardCap(st), teemoStrategy.BOARD_PRIO)
      .forEach((p) => { out[p.id] = true; });
    return out;
  }

  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = teemoStrategy.suggestedBoardIds(st);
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
      ? teemoStrategy.selectForBoard(pool, boardCap(st), teemoStrategy.BOARD_PRIO)
      : pool;
    const layout = teemoStrategy.POS_STD;
    const out: PlacedUnit[] = [];
    const used: Record<string, boolean> = {};
    const placeAt = function(p: PlacedUnit, pos: PosCoord | null | undefined): boolean {
      if (!pos || used[`${pos[0]  },${  pos[1]}`])
        return false;

      used[`${pos[0]  },${  pos[1]}`] = true;
      out.push(Object.assign({}, p, { pos: [pos[0], pos[1]] }));
      return true;
    };
    const hasTeemo = selected.some((p) => p.id === "teemo18");
    const frontSelected = selected.filter((p) => teemoStrategy
      .FRONT
      .indexOf(p.id) >= 0);
    frontSelected.sort((a, b) => {
      const ca = (teemoStrategy.POS_FRONT[a.id] && teemoStrategy.POS_FRONT[a.id][1]) || 3;
      const cb = (teemoStrategy.POS_FRONT[b.id] && teemoStrategy.POS_FRONT[b.id][1]) || 3;
      return ca - cb;
    });
    const frontCols = colsCentered(frontSelected.length);
    const frontColById: Record<string, number> = {};
    frontSelected.forEach((p, i) => { frontColById[p.id] = frontCols[i]; });
    const backColById: Record<string, number> = {};

    if (!hasTeemo) {
      const backSelected = selected.filter((p) => teemoStrategy
        .FRONT
        .indexOf(p.id) < 0);
      backSelected.sort((a, b) => {
        let ca = (layout[a.id] && layout[a.id][1]);
        let cb = (layout[b.id] && layout[b.id][1]);
        if (ca === undefined)
          ca = 3;

        if (cb === undefined)
          cb = 3;

        return ca - cb;
      });
      const backCols = colsCentered(backSelected.length);
      backSelected.forEach((p, i) => { backColById[p.id] = backCols[i]; });
    }

    const order = selected
      .slice()
      .sort((a, b) => {
      let pa = teemoStrategy
        .BOARD_PRIO
        .indexOf(a.id);
      if (pa < 0)
        pa = BOARD_PRIO_NONE;

      let pb = teemoStrategy
        .BOARD_PRIO
        .indexOf(b.id);
      if (pb < 0)
        pb = BOARD_PRIO_NONE;

      return pa - pb;
    });
    order.forEach((p) => {
      const ideal = layout[p.id];

      if (teemoStrategy
        .FRONT
        .indexOf(p.id) >= 0 && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]]))
          return;
      }

      if (backColById[p.id] !== undefined) {
        if (placeAt(p, [3, backColById[p.id]]))
          return;
      }

      if (hasTeemo && ideal && placeAt(p, ideal))
        return;

      let row = teemoStrategy
        .FRONT
        .indexOf(p.id) >= 0
        ? 0
        : 3;
      if (ideal)
        row = ideal[0];

      if (teemoStrategy
        .FRONT
        .indexOf(p.id) >= 0)
        row = 0;

      if (teemoStrategy
        .BACK_IDS
        .indexOf(p.id) >= 0 && row === 0)
        row = 3;

      let empty = firstEmpty(out, ideal || [row, 3]);

      if (empty) {

        if (teemoStrategy
          .FRONT
          .indexOf(p.id) >= 0 && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        if (teemoStrategy
          .BACK_IDS
          .indexOf(p.id) >= 0 && empty[0] === 0) {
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
    const ideals: PlacedUnit[] = [];

    if (typeof st === "object" && st) {
      teemoStrategy
        .suggestPositions(placed, st)
        .forEach((p) => {
        idealById[p.id] = p;
        ideals.push(p);
      });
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

    // Empty board slots: ADD owned units selected by selectForBoard (same path as Eclipse).
    ideals.forEach((want) => {
      if (byId[want.id] || !want.pos)
        return;

      notes.push(`ADD ${  UNIT[want.id].name  } to row ${  want.pos[0] + 1  }, column ${  want.pos[1] + 1}`);
    });
    teemoStrategy
      .CARRY_IDS
      .concat(teemoStrategy.UTILITY_IDS, teemoStrategy.EARLY_AP, ["kogmaw"])
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] === 0) {
        notes.push(`MOVE ${  UNIT[id].name  } to the back row`);
        bad[id] = true;
      }

    });
    teemoStrategy
      .FRONT
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] !== 0 && !bad[id]) {
        notes.push(`MOVE ${  UNIT[id].name  } to the front row`);
        bad[id] = true;
      }

    });
    const teemo = byId.teemo18;

    if (teemo && !bad.teemo18) {
      const corner = (teemo.pos[0] === 3 && (teemo.pos[1] === 0 || teemo.pos[1] === 6));

      if (!corner) {
        notes.push("MOVE Teemo to a back-row corner");
        bad.teemo18 = true;
      }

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

    const inRank = teemoStrategy.itemRank(uid, incomingId);
    if (inRank >= ITEM_RANK_NONE)
      return null;

    let worst: string | null = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId)
        return null;

      const r = teemoStrategy.itemRank(uid, iid);

      if (r > worstRank) {
        worstRank = r;
        worst = iid;
      }

    }
    return (!worst || inRank >= worstRank)
      ? null
      : worst;
  }

  /** Teemo, Alistar, and LeBlanc each hold 3 completed items. */
  coreTrioFull(st: CoachState): boolean {
    return ["teemo18", "alistar", "leblanc"].every((id) => {
      return (!(st.stars[id] > 0))
        ? false
        : worn(st, id)
          .filter((e) => e.kind === "item")
          .length >= 3;
    });
  }

  itemFilled(st: CoachState, id: string): boolean {
    return worn(st, id)
      .filter((e) => e.kind === "item")
      .length >= 3 || holdsTg(st, id);
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    if (it.emblem)
      return null;

 // data gap — no sourced emblem holder
    const hasTeemo = (st
      .stars
      .teemo18 || 0) > 0;
    const hasLb = (st
      .stars
      .leblanc || 0) > 0;
    const hasAli = (st
      .stars
      .alistar || 0) > 0;
    const ok = function(id: string): boolean {
      if (id === fromId || !(st.stars[id] > 0) || !teemoStrategy.onSuggestedBoard(st, id) || claimed[id])
        return false;

      if (holdsTg(st, id))
        return false;

      if (it.id === "tg")
        return freeSlots(st, id) >= 3;

      const _cb16 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      if (_cb16)
        return false;

      // Alistar BiS allows Gargoyle ×2

      if (it.id === "gargoyle" && id === "alistar") {
        const n = worn(st, id)
          .filter((e) => e.kind === "item" && e.id === "gargoyle")
          .length;
        return (n >= 2)
          ? false
          : freeSlots(st, id) > 0;
      }

      return freeSlots(st, id) > 0;
    };

    return (it.id === "tg")
      ? teemoStrategy.CARRY_IDS.filter(ok)[0] || null
      : (it.role === "SPECIAL")
      ? teemoStrategy.ITEM_PRIO.filter(ok)[0] || null
      : (it.role === "CARRY")
      ? (hasTeemo && ok("teemo18"))
        ? "teemo18"
        : (hasLb && ok("leblanc"))
        ? "leblanc"
        : (teemoStrategy.coreTrioFull(st) && ok("morgana"))
        ? "morgana"
        : (!hasTeemo && !hasLb && ok("veigar"))
        ? "veigar"
        : null
      : (it.role === "TANK")
      ? (hasAli && ok("alistar"))
        ? "alistar"
        : (ok("kobuko18"))
        ? "kobuko18"
        : (ok("sentinel"))
        ? "sentinel"
        : (ok("hecarim"))
        ? "hecarim"
        : (ok("rammus"))
        ? "rammus"
        : null
      : teemoStrategy.ITEM_PRIO.filter(ok)[0] || null;
  }

  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    const dest = teemoStrategy.itemDest(it, fromId, st, eclipse, claimed);
    return (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest))
      ? dest
      : (it.emblem)
      ? null
      : null;
  }

  bestHolder(compId: string, st: CoachState, eclipse: EclipsePlan, slots: SlotMap | null | undefined): string | null {
    const holdsComp = function(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    };
    const keepParked = (st.comps[compId] || 0) <= 0;
    const open = function(uid: string): boolean {
      return (!(st.stars[uid] > 0))
        ? false
        : (!teemoStrategy.onSuggestedBoard(st, uid))
        ? false
        : (holdsTg(st, uid))
        ? false
        : (holdsComp(uid))
        ? false
        : (slots)
        ? (slots[uid] || 0) > 0
        : freeSlots(st, uid) > 0;
    };
    const matches: RankMatch[] = [];
    teemoStrategy
      .ITEM_PRIO
      .forEach((uid) => {
      // Morgana only parks AP comps after trio is full
      if (uid === "morgana" && !teemoStrategy.coreTrioFull(st))
        return;

      const ranked = UNIT[uid].ranked || [];
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it || it.emblem)
          continue;

        if (it.a !== compId && it.b !== compId)
          continue;

        const _cb17 = worn(st, uid).some((e) => e.kind === "item" && e.id === it.id);
        if (_cb17)
          continue;

        matches.push({ uid: uid, owned: (st.stars[uid] || 0) > 0, rank: j });
        break;
      }
    });
    matches.sort((a, b) => a.rank - b.rank);

    if (keepParked) {
      const parked = matches.filter((m) => m.owned && holdsComp(m.uid) && teemoStrategy.onSuggestedBoard(st, m.uid) && !holdsTg(st, m.uid))[0];
      if (parked)
        return parked.uid;
    }

    if (!matches.length) {
      const carryish: Record<string, number> = { sword: 1, bow: 1, rod: 1, gloves: 1, tear: 1 };
      const prefer = carryish[compId]
        ? teemoStrategy
          .CARRY_IDS
          .concat(
          (st
            .stars
            .teemo18 || 0) > 0 || (st
            .stars
            .leblanc || 0) > 0
            ? []
            : teemoStrategy.EARLY_AP
        )
        : teemoStrategy.TANK_IDS;

      if (keepParked) {
        const parkedRole = prefer.filter((id) => (st.stars[id] || 0) > 0 && teemoStrategy.onSuggestedBoard(st, id)
          && !holdsTg(st, id) && holdsComp(id))[0];
        if (parkedRole)
          return parkedRole;
      }

      return prefer.filter(open)[0] || teemoStrategy.ITEM_PRIO.filter(open)[0] || null;
    }

    const ownedOpen = matches.filter((m) => m.owned && open(m.uid))[0];
    if (ownedOpen)
      return ownedOpen.uid;

    const anyOpen = matches.filter((m) => open(m.uid))[0];
    return (anyOpen)
      ? anyOpen.uid
      : teemoStrategy.ITEM_PRIO.filter(open)[0] || null;
  }

  rankedWhy(uid: string, iid: string): string {
    const r = teemoStrategy.itemRank(uid, iid);
    return (r >= ITEM_RANK_NONE || !UNIT[uid])
      ? ""
      : (r === 0)
      ? `BiS for ${  UNIT[uid].name}`
      : `${UNIT[uid].name  } #${  r + 1}`;
  }

  placeItemWhy(it: ItemDef, dest: string | null, _st: CoachState, _eclipse: EclipsePlan): string {
    if (!it || !dest || !UNIT[dest])
      return "";

    const ranked = teemoStrategy.rankedWhy(dest, it.id);
    return (ranked)
      ? ranked
      : (it.id === "tg")
      ? "empty carry for TG"
      : (it.role === "SPECIAL")
      ? "+1 board slot"
      : (it.role === "TANK" && teemoStrategy
      .TANK_IDS
      .indexOf(dest) >= 0)
      ? "primary tank"
      : (it.role === "CARRY" && teemoStrategy
      .CARRY_IDS
      .indexOf(dest) >= 0)
      ? "free carry slot"
      : (dest === "morgana")
      ? "utility after cores full"
      : (dest === "veigar")
      ? "early AP park"
      : "free slot";
  }

  placeCompWhy(compId: string, unitId: string, hint: string, st: CoachState): string {
    const h = String(hint || "").trim();
    if (h)
      return h
        .replace(/^\(+/, "")
        .replace(/\)+$/, "")
        .trim();

    if (!unitId || !UNIT[unitId])
      return "park until pair";

    const ranked = UNIT[unitId].ranked || [];
    for (let i = 0; i < ranked.length; i++) {
      const it = ITEM[ranked[i]];
      if (!it || it.emblem)
        continue;

      if (it.a !== compId && it.b !== compId)
        continue;

      const _cb18 = worn(st, unitId).some((e) => e.kind === "item" && e.id === it.id);
      if (_cb18)
        continue;

      const label = it.short || it.name;
      return (i === 0)
        ? `for BiS ${  label}`
        : `for ${  label}`;
    }
    return "park until pair";
  }

  moveItemWhy(it: ItemDef, fromId: string, destId: string | null, _st: CoachState, _eclipse: EclipsePlan): string {
    if (!it)
      return "";

    if (!destId)
      return "wrong holder";

    const ranked = teemoStrategy.rankedWhy(destId, it.id);
    return (ranked)
      ? ranked
      : (it.role === "TANK" && teemoStrategy
      .CARRY_IDS
      .indexOf(fromId) >= 0)
      ? "tank item off carry"
      : (it.role === "CARRY" && teemoStrategy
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
    const dest = teemoStrategy.relocateDest(st, it, uid, eclipse, {});
    return (dest)
      ? `SWAP ${  name  } off ${  UNIT[uid].name  } onto ${  UNIT[dest].name}`
      : `SWAP ${  name  } off ${  UNIT[uid].name  } to the bench`;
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
        return "Alistar double Gargoyle";

      if (n.length <= GOLD_ROLL_FLOOR)
        return n;
    }

    if (item && unitId) {
      const r = teemoStrategy.rankedWhy(unitId, item.id);
      if (r)
        return r;
    }

    return "";
  }

  noteWhy(raw: CoachNote | null | undefined): string {
    return raw && typeof raw === "object" && raw.why
      ? String(raw.why).trim()
      : "";
  }

  isCompUseful(compId: string, st: CoachState, _eclipse: EclipsePlan): boolean {

    if (compId === "spatula" || compId === "pan") {
      const _cb19 = ITEMS.some((it) => it.role === "SPECIAL" && it.a && it.b && (it.a === compId || it.b === compId));
      if (_cb19)
        return true;
    }

    for (let i = 0; i < teemoStrategy
      .ITEM_PRIO
      .length; i++) {
      const uid = teemoStrategy.ITEM_PRIO[i];
      if (!(st.stars[uid] > 0))
        continue;

      const ranked = UNIT[uid].ranked || [];
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it || it.emblem)
          continue;

        if (it.a !== compId && it.b !== compId)
          continue;

        const _cb20 = worn(st, uid).some((e) => e.kind === "item" && e.id === it.id);
        if (_cb20)
          continue;

        return true;
      }
    }
    return false;
  }

  isItemUseful(itemId: string, unitId: string, st: CoachState, _eclipse: EclipsePlan): boolean {
    const it = ITEM[itemId];
    if (!it)
      return false;

    if (it.emblem || it.role === "SPECIAL")
      return true;

    if (UNIT[unitId] && (UNIT[unitId].ranked || []).indexOf(itemId) >= 0) {
      return (teemoStrategy
        .TANK_IDS
        .indexOf(unitId) >= 0 && it.role === "CARRY")
        ? false
        : (teemoStrategy
          .CARRY_IDS
          .indexOf(unitId) >= 0 && it.role === "TANK")
        ? false
        : true;
    }

    for (let i = 0; i < teemoStrategy
      .ITEM_PRIO
      .length; i++) {
      if (!(st.stars[teemoStrategy.ITEM_PRIO[i]] > 0))
        continue;

      if ((UNIT[teemoStrategy.ITEM_PRIO[i]].ranked || []).indexOf(itemId) >= 0)
        return true;
    }
    return (it.role === "TANK" && teemoStrategy
      .TANK_IDS
      .indexOf(unitId) >= 0)
      || (it.role === "CARRY" && teemoStrategy
        .CARRY_IDS
        .indexOf(unitId) >= 0);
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
    const plan = teemoStrategy.eclipsePlan(owned, st
      .comps
      .spatula, st
      .comps
      .tear, stage, false);
    const traits = teemoStrategy.traitCounts(owned, teemoStrategy.emblemBonus(st));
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
    const hpPressure = function(): string | null {
      return (!bleed)
        ? null
        : (hp < HP_CRITICAL)
        ? `Under ${  hp  } HP — spend everything to stabilize`
        : `Under ${  hp  } HP — spend to stabilize`;
    };
    const interestSave = function(amount: number): string | null {
      return (noInterest)
        ? null
        : teemoStrategy.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    };
    // Structured STRATEGY-panel entries: the GUIDANCE finalizer turns them into the PLAY bullet.
    const play: PlayEntry[] = [];
    const pack = function(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean);
      if (lobby)
        body = body.filter((line) => String(line).indexOf("SAVE ") !== 0);

      const hpLine = hpPressure();
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      const r = lobby
        ? [lobby].concat(body)
        : body;
      const out: DecideResult = {
        action: action,
        reasons: r.slice(0, lobby || hpLine
          ? 5
          : 4),
        eclipse: plan,
        traits: traits
      };

      if (play.length)
        out.play = play.slice();

      return out;
    };
    const reasons: Array<string | null> = [];

    if (plan === false) {
      reasons.push("PIVOT back to Eclipse: no Teemo or Alistar by 4-1");
      return pack("PIVOT", reasons);
    }

    if (stageGe(stage, "2-1") && !stageGe(stage, "3-1")) {
      reasons.push("KEEP Teemo itemized early: craft any AP item on him to win-streak stage 2");
    }

    reasons.push("KEEP collecting Teemo's mushrooms: red = 1 reroll, green = 1 HP, yellow = 2 XP");
    play.push({ unit: "morgana", reason: "utility holder only after Teemo, Alistar and LeBlanc have 3 items" });

    if (stage === "2-1" || stage === "3-2" || stage === "4-2") {
      teemoStrategy
        .augmentNotes
        .forEach((n) => reasons.push(n));
    }

    // Early levels: 4 @ 2-1, 5 @ 2-5, 6 @ 3-2

    if (level < 4) {

      if (stageGe(stage, "2-1") || allIn || bleed) {
        const cost4 = goldToBuyXp(xpToReach(level, st.xp, 4, !!st.cheapLevels));

        if (gold >= cost4 || bleed || allIn) {
          reasons.unshift(teemoStrategy.buyXpLine(st, 4, { spendAll: allIn || bleed }) || "BUY XP to level 4");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(teemoStrategy.buyXpLine(st, 4) || "BUY XP to level 4");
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
          reasons.unshift(teemoStrategy.buyXpLine(st, 5, { spendAll: allIn || bleed }) || "BUY XP to level 5");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(teemoStrategy.buyXpLine(st, 5) || "BUY XP to level 5");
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
          reasons.unshift(teemoStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed }) || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(teemoStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 6: roll for CORE3 (Teemo + Alistar)
    const missCore = missing3(st.stars, teemoStrategy.CORE3);

    if (missCore && level === 6) {
      let cut = GOLD_INTEREST;
      if (allIn || hp < HP_SOFT)
        cut = 0;
      else if (stageGe(stage, "4-1") && hp < HP_MID)
        cut = GOLD_SAVE_LOW;
      else if (late)
        cut = GOLD_SAVE_MID;

      if (noInterest)
        cut = 0;

      const who = `${UNIT[missCore].name  } 3`;
      const stay = "STAY at level 6. Slow roll above 50 until Teemo and Alistar are 3-star";

      if (gold > cut || bleed || allIn) {
        reasons.unshift(stay);
        reasons.unshift(teemoStrategy.rollUntilLine(who, cut, gold));
        return pack("ROLL", reasons);
      }

      reasons.unshift(stay);
      reasons.unshift(noInterest
        ? null
        : teemoStrategy.saveLine(gold, cut || GOLD_INTEREST));
      return pack("HOLD", reasons);
    }

    // CORE3 done at 6 → level to 7 with 10+ gold leftover

    if (level === 6 && !missCore) {
      const cost7 = goldToBuyXp(xpToReach(level, st.xp, 7, !!st.cheapLevels));

      if (gold >= cost7 + 10 || bleed || allIn) {
        reasons.unshift(teemoStrategy.buyXpLine(st, 7, { spendAll: allIn || bleed }) || "BUY XP to level 7");
        return pack("LEVEL", reasons);
      }

      reasons.unshift(teemoStrategy.buyXpLine(st, 7) || "BUY XP to level 7");
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    // Level 7–8: LeBlanc dig rule before leveling further
    const lbStars = st
      .stars
      .leblanc || 0;

    if ((level === 7 || level === 8) && lbStars < 3 && lbStars === 2) {
      const x = teemoStrategy.extrasOf(st, "leblanc");

      if (x >= 5 && (gold > GOLD_SAVE_LOW || bleed || allIn)) {
        reasons.unshift(teemoStrategy.rollUntilLine("LeBlanc 3", allIn || hp < HP_SOFT
          ? 0
          : GOLD_SAVE_LOW, gold));
        return pack("ROLL", reasons);
      }

      if (x >= 4 && (gold > GOLD_SAVE_MID || bleed || allIn)) {
        reasons.unshift(teemoStrategy.rollUntilLine("LeBlanc 3", allIn || hp < HP_SOFT
          ? 0
          : GOLD_SAVE_MID, gold));
        return pack("ROLL", reasons);
      }

    }

    if (level === 7) {
      play.push({ unit: "morgana", reason: "level 8 for Invoker 3" });
      play.push({ unit: "sentinel", reason: "level 8 for Invoker 3" });
      const cost8 = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));

      if (gold >= cost8 || bleed || allIn) {
        reasons.unshift(teemoStrategy.buyXpLine(st, 8, { spendAll: allIn || bleed }) || "BUY XP to level 8");
        return pack("LEVEL", reasons);
      }

      reasons.unshift(teemoStrategy.buyXpLine(st, 8) || "BUY XP to level 8");
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    if (level === 8) {
      const to9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

      if (gold >= to9 || bleed || allIn) {
        reasons.unshift(teemoStrategy.buyXpLine(st, 9, { spendAll: bleed || allIn }) || "BUY XP to level 9");
        play.push({ unit: "kogmaw", reason: "level 9 for Invoker 4" });
        return pack("LEVEL", reasons);
      }

      if (!noInterest)
        reasons.unshift(teemoStrategy.saveLine(gold, GOLD_INTEREST));

      return pack("HOLD", reasons);
    }

    if (level >= 9) {

      if (allIn && gold > 0) {
        reasons.unshift("ROLL. Spend all gold");
        return pack("ROLL", reasons);
      }

      reasons.unshift("Play the board");
      return pack("HOLD", reasons);
    }

    reasons.unshift(interestSave(gold));
    return pack("HOLD", reasons);
  }

  suggestBuilds(st: CoachState, eclipse: EclipsePlan): SuggestBuildsResult {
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
    const prio = teemoStrategy.ITEM_PRIO;
    let slots: SlotMap = {};
    activeUnits().forEach((u) => { slots[u.id] = freeSlots(st, u.id); });
    const builds: BuildRow[] = [];
    const already = function(uid: string, iid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
    };
    const looseCount = function(compId: string): number {
      let wornN = 0;
      activeUnits().forEach((u) => { wornN += wornPool[u.id][compId] || 0; });
      return (pool[compId] || 0) - wornN;
    };
    const looseCan = function(a: string | null | undefined, b: string | null | undefined): boolean {
      return (a === b)
        ? looseCount(a) >= 2
        : looseCount(a) >= 1 && looseCount(b) >= 1;
    };
    const takeOne = function(compId: string, prefer: string | null, benchOnly?: boolean): string | null | false {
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

      if ((pool[compId] || 0) <= 0)
        return false;

      pool[compId] -= 1;
      return null;
    };
    const give = function(uid: string, item: ItemDef, note: string, benchOnly?: boolean): boolean {
      if (!item || !UNIT[uid])
        return false;

      if (!(st.stars[uid] > 0) || !teemoStrategy.onSuggestedBoard(st, uid))
        return false;

      const gargN = worn(st, uid)
        .filter((e) => e.kind === "item" && e.id === "gargoyle")
        .length
        + builds
          .filter((b) => b.unit === uid && b
          .item
          .id === "gargoyle")
          .length;
      const alistarGargOk = item.id === "gargoyle" && uid === "alistar" && gargN < 2;

      if (already(uid, item.id) && !alistarGargOk) {
        if (item.id !== "gargoyle" || uid !== "alistar")
          return false;

        if (gargN >= 2)
          return false;
      } else if (already(uid, item.id)) {
        return false;
      }

      if (item.emblem)
        return false;

 // data gap
      // Role guards
      if (item.role === "CARRY" && teemoStrategy
        .TANK_IDS
        .indexOf(uid) >= 0)
        return false;

      if (item.role === "TANK" && (teemoStrategy
        .CARRY_IDS
        .indexOf(uid) >= 0 || teemoStrategy
        .UTILITY_IDS
        .indexOf(uid) >= 0))
        return false;

      if (uid === "morgana" && item.role === "CARRY" && !teemoStrategy.coreTrioFull(st))
        return false;

      const hasCoreCarry = (st
        .stars
        .teemo18 || 0) > 0 || (st
        .stars
        .leblanc || 0) > 0;
      if (uid === "veigar" && item.role === "CARRY" && hasCoreCarry)
        return false;

      if (benchOnly
        ? !looseCan(item.a, item.b)
        : !canMake(pool, item.a, item.b))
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
      const srcA = takeOne(item.a, benchOnly
        ? null
        : uid, benchOnly);
      const srcB = takeOne(item.b, benchOnly
        ? null
        : uid, benchOnly);

      if (srcA === false || srcB === false) {
        pool = snapPool; wornPool = snapWorn; slots = snapSlots;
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
        offId = teemoStrategy.upgradeOff(st, uid, item.id);

        if (!offId) {
          pool = snapPool; wornPool = snapWorn; slots = snapSlots;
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
    };
    const holdsOpen = function(id: string): boolean {
      return (st.stars[id] || 0) > 0 && teemoStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0 && !holdsTg(st, id);
    };
    // Tactician only (no emblems)
    const tactHolder = function(): string | null {
      return prio.find((id) => (st.stars[id] || 0) > 0 && teemoStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0) || null;
    };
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
      if (uid === "morgana" && !teemoStrategy.coreTrioFull(st))
        return;

      const top = UNIT[uid].ranked[0];
      if (top && ITEM[top] && !ITEM[top].emblem)
        give(uid, ITEM[top], `${UNIT[uid].name  } #1`);
    });
    prio.forEach((uid) => {
      if (uid === "morgana" && !teemoStrategy.coreTrioFull(st))
        return;

      (UNIT[uid].ranked || []).forEach((iid) => {
        if (!ITEM[iid] || ITEM[iid].emblem)
          return;

        give(uid, ITEM[iid], `${UNIT[uid].name  } #${  (UNIT[uid].ranked || []).indexOf(iid) + 1}`);
      });
    });
    // Alistar double Gargoyle

    if ((st
      .stars
      .alistar || 0) > 0 && holdsOpen("alistar")) {
      const gargHeld = worn(st, "alistar")
        .filter((e) => e.kind === "item" && e.id === "gargoyle")
        .length;
      const gargBuilt = builds
        .filter((b) => b.unit === "alistar" && b
        .item
        .id === "gargoyle")
        .length;

      if (gargHeld + gargBuilt < 2 && canMake(pool, "vest", "cloak")) {
        give("alistar", ITEM.gargoyle, "Alistar double Gargoyle");
      }

    }

    let progressed = true;
    while (progressed) {
      progressed = false;
      for (let i = 0; i < prio.length; i++) {
        const uid = prio[i];
        if (uid === "morgana" && !teemoStrategy.coreTrioFull(st))
          continue;

        if (!(st.stars[uid] > 0) || (slots[uid] || 0) <= 0)
          continue;

        for (let j = 0; j < (UNIT[uid].ranked || []).length; j++) {
          const rid = UNIT[uid].ranked[j];
          if (!ITEM[rid] || ITEM[rid].emblem)
            continue;

          if (give(uid, ITEM[rid], `Leftover for ${  UNIT[uid].name}`)) { progressed = true; break; }

        }
        if (progressed)
          break;
      }
      if (progressed)
        continue;

      const preferTank = prio.find((id) => holdsOpen(id) && teemoStrategy
        .TANK_IDS
        .indexOf(id) >= 0);
      const preferCarry = prio.find((id) => holdsOpen(id) && teemoStrategy
        .CARRY_IDS
        .indexOf(id) >= 0);
      const order = ITEMS.filter((it) => !it.emblem && it.role !== "SPECIAL");
      for (let k = 0; k < order.length; k++) {
        const it = order[k];
        let dest2: string | null | undefined = null;
        if (it.role === "TANK")
          dest2 = preferTank;
        else if (it.role === "CARRY")
          dest2 = preferCarry || (
          !(st
            .stars
            .teemo18 > 0) && !(st
            .stars
            .leblanc > 0) && holdsOpen("veigar")
            ? "veigar"
            : null
        );
        else
          dest2 = preferCarry || preferTank;

        if (dest2 && give(dest2, it, `Pair leftover components — ${  it.short  } on ${  UNIT[dest2].name}`, true)) {
          progressed = true;
          break;
        }

      }
    }
    const places: PlaceRow[] = [];
    const addPlace = function(compId: string, unitId: string | null | undefined, why: string, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId])
        return;

      if (!(st.stars[unitId] > 0) || !teemoStrategy.onSuggestedBoard(st, unitId))
        return;

      if ((slots[unitId] || 0) <= 0 || holdsTg(st, unitId))
        return;

      const _cb21 = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      if (_cb21)
        return;

      const _cb22 = places.some((p) => p.comp === compId);
      if (_cb22)
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      slots[unitId] = (slots[unitId] || 0) - 1;
    };
    COMP8
      .concat(["spatula", "pan"])
      .forEach((c) => {
      if (!(pool[c] > 0))
        return;

      addPlace(c, teemoStrategy.bestHolder(c, st, eclipse, slots), "");
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp")
        return;

      addPlace(eq.id, teemoStrategy.bestHolder(eq.id, st, eclipse, slots), "", i);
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
      // Prefer Codex hold order
      teemoStrategy
        .PICK_ORDER
        .forEach((cid) => {
        if (leftoverIds.indexOf(cid) < 0)
          return;

        prio.forEach((uid) => {
          (UNIT[uid].ranked || []).forEach((iid) => {
            if (picks.length >= 3)
              return;

            const it = ITEM[iid];
            if (!it || it.emblem)
              return;

            const _cb23 = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
            if (_cb23)
              return;

            if (it.a !== cid && it.b !== cid)
              return;

            const other = it.a === cid
              ? it.b
              : it.a;
            if (other !== cid && (pool[other] || 0) > 0)
              return;

            if (other === cid && (pool[cid] || 0) >= 2)
              return;

            addPick(other);
          });
        });
      });
      leftoverIds.forEach((c) => {
        prio.forEach((uid) => {
          (UNIT[uid].ranked || []).forEach((iid) => {
            if (picks.length >= 3)
              return;

            const it = ITEM[iid];
            if (!it || it.emblem)
              return;

            const _cb24 = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
            if (_cb24)
              return;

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
      pickLine = needPairLine(leftoverIds, picks);
      need = { held: leftoverIds.slice(), picks: picks.slice() };
    }

    const result: SuggestBuildsResult = { builds: builds, places: places, pickLine: pickLine };

    if (need)
      result.need = need;

    return result;
  }

  itemNotes(st: CoachState): CoachNote[] {
    const notes: CoachNote[] = [];
    const eclipse = eclOf(st);
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    const late = stageGe(stage, "4-1") || num(st.players || "8", 8) <= 4;
    const claimed: ClaimMap = {};
    const claim = function(id: string | null | undefined): void {
      if (id)
        claimed[id] = true;
    };
    const nameList = function(names: string[]): string {
      return (names.length <= 1)
        ? names[0] || ""
        : (names.length === 2)
        ? `${names[0]  } and ${  names[1]}`
        : `${names
          .slice(0, -1)
          .join(", ")  }, and ${  names[names.length - 1]}`;
    };
    const moveOnto = function(it: ItemDef, fromId: string, fromName: string, dest: string | null): void {
      const why = teemoStrategy.moveItemWhy(it, fromId, dest, st, eclipse);

      if (!dest) {
        notes.push({
          text: `MOVE ${  it.name  } off ${  fromName  } to the bench`,
          why: why,
          move: { kind: "item", from: fromId, to: null, item: it.id }
        });
        return;
      }

      const off = teemoStrategy.upgradeOff(st, dest, it.id);

      if (freeSlots(st, dest) <= 0 || holdsTg(st, dest)) {
        if (!off)
          return;

        const offHome = teemoStrategy.relocateDest(st, ITEM[off], dest, eclipse, claimed);
        notes.push({
          text: `${teemoStrategy.swapOffClause(st, dest, off, eclipse)  }. MOVE ${  it.name  } off ${  fromName  } onto ${  UNIT[dest].name}`,
          why: why,
          move: {
            kind: "steps",
            steps: [
              { kind: "item", from: dest, to: offHome || null, item: off },
              { kind: "item", from: fromId, to: dest, item: it.id }
            ]
          }
        });
        claim(dest);
        return;
      }

      notes.push({
        text: `MOVE ${  it.name  } off ${  fromName  } onto ${  UNIT[dest].name}`,
        why: why,
        move: { kind: "item", from: fromId, to: dest, item: it.id }
      });
      claim(dest);
    };
    activeUnits().forEach((u) => {
      if (!(st.stars[u.id] > 0))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id])
          return;

        const it = ITEM[e.id];
        if (it.emblem || it.role === "SPECIAL")
          return;

        const wrongRole = (it.role === "CARRY" && teemoStrategy
          .TANK_IDS
          .indexOf(u.id) >= 0)
          || (it.role === "TANK" && (teemoStrategy
            .CARRY_IDS
            .indexOf(u.id) >= 0 || teemoStrategy
            .UTILITY_IDS
            .indexOf(u.id) >= 0));
        const dest = teemoStrategy.itemDest(it, u.id, st, eclipse, claimed);

        if (!dest || dest === u.id) {
          // Wrong role with no better holder — leave parked (anti-bounce)
          return;
        }

        const betterRank = teemoStrategy.itemRank(dest, it.id) < teemoStrategy.itemRank(u.id, it.id);
        if (!betterRank && !wrongRole && (UNIT[u.id].ranked || []).indexOf(it.id) >= 0)
          return;

        moveOnto(it, u.id, u.name, dest);
      });
    });
    // Teemo core BUILD (JG + Shojin + Flail/Deathcap/Blue) from Teemo's own slots

    if ((st
      .stars
      .teemo18 || 0) > 0) {
      const got: Record<string, boolean> = {};
      worn(st, "teemo18").forEach((e) => {
        if (e.kind === "item")
          got[e.id] = true;
      });
      const hasThird = got.flail || got.dcap || got.blue;
      const missing: string[] = [];
      if (!got.jg && ITEM.jg)
        missing.push(ITEM
          .jg
          .name);

      if (!got.shojin && ITEM.shojin)
        missing.push(ITEM
          .shojin
          .name);

      if (!hasThird) {
        const third = ITEM.flail || ITEM.dcap || ITEM.blue;
        if (third)
          missing.push(third.name);
      }

      if (missing.length && (worn(st, "teemo18").length > 0 || (st
        .stars
        .teemo18 || 0) >= 2)) {
        notes.push(`BUILD ${  nameList(missing)  } for Teemo`);
      }

    }

    // Craft warning from stage 4

    if (late) {
      const craftSeen: Record<string, boolean> = {};
      activeUnits().forEach((u) => {
        if (!(st.stars[u.id] > 0))
          return;

        const held = worn(st, u.id);
        held.forEach((e) => {
          if (e.kind !== "comp")
            return;

          const key = `${u.id  }:${  e.id}`;
          if (craftSeen[key])
            return;

          let partner: string | null = null;
          let crafted: ItemDef | null = null;
          let bestScore = CRAFT_SCORE_NONE;
          const consider = function(cid: string, it: ItemDef | null | undefined): void {
            if (!it || it.emblem || it.role === "SPECIAL")
              return;

            const _cb25 = held.some((x) => x.kind === "item" && x.id === it.id);
            if (_cb25)
              return;

            const ranked = UNIT[u.id].ranked || [];
            const rank = ranked.indexOf(it.id);
            const useful = rank >= 0
              || (it.role === "CARRY" && teemoStrategy
                .CARRY_IDS
                .indexOf(u.id) >= 0)
              || (it.role === "TANK" && teemoStrategy
                .TANK_IDS
                .indexOf(u.id) >= 0);
            if (!useful)
              return;

            const score = rank >= 0
              ? rank
              : HOLDER_SCORE_UNRANKED;
            if (score >= bestScore)
              return;

            partner = cid;
            crafted = it;
            bestScore = score;
          };
          held.forEach((e2) => {
            if (e2.kind !== "comp" || e2 === e)
              return;

            consider(e2.id, pairItem(e.id, e2.id));
          });
          COMP8
            .concat(["spatula", "pan"])
            .forEach((cid) => {
            const heldHasComp = held.some((x) => x.kind === "comp" && x.id === cid && x !== e);
            if (!((st.comps[cid] || 0) > 0) && !heldHasComp)
              return;

            consider(cid, pairItem(e.id, cid));
          });
          if (!crafted)
            return;

          craftSeen[key] = true;
          notes.push({
            text: `Raw ${  compFull(e.id)  } on ${  u.name  } — craft into ${  crafted.name}`,
            why: "craft ready"
          });
        });
      });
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
    const noteText = function(raw: CoachNote | null | undefined): string {
      return (raw && typeof raw === "object")
        ? String(raw.text || "")
        : String(raw || "");
    };
    const noteMove = function(raw: CoachNote | null | undefined): MoveAction | null {
      return raw && typeof raw === "object" && raw.move
        ? raw.move
        : null;
    };
    const classify = function(text: string, craft: number | null | undefined, place: PlaceAction | null | undefined): string {
      const t = String(text || "").replace(/^\s+/, "");
      return (/Under \d+ HP|spend everything|spend to stabilize/i.test(t))
        ? "hp"
        : (/^BENCH\b/.test(t))
        ? "board"
        : (/^ADD\b/.test(t))
        ? "board"
        : (/^MOVE .+ to (the )?(front|back) row/.test(t))
        ? "board"
        : (/^MOVE .+ to row \d/.test(t))
        ? "board"
        : (/^MOVE Teemo to a back-row corner/.test(t))
        ? "board"
        : (/^Raw /i.test(t))
        ? "items"
        : (/^MOVE .+ off .+ onto /.test(t))
        ? "items"
        : (/^MOVE .+ off .+ to the bench/.test(t))
        ? "items"
        : (/^SWAP .+ off /.test(t))
        ? "items"
        : (/^REMOVE /.test(t))
        ? "items"
        : (craft != null)
        ? "craft"
        : (place)
        ? "craft"
        : (/^COMBINE\b/.test(t))
        ? "craft"
        : (/^PLACE\b/.test(t))
        ? "craft"
        : (/^Craft\b/i.test(t))
        ? "craft"
        : (/^BUILD\b/.test(t))
        ? "later"
        : (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t) || /^STAY\b/.test(t))
        ? "econ"
        : "later";
    };
    const add = function(text: string | null | undefined, craft?: number | null, place?: PlaceAction | null, move?: MoveAction | null, why?: string | null): void {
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
        text: text,
        craft: craft == null
          ? null
          : craft,
        place: place || null,
        move: move || null,
        why: whyText || null
      });
    };
    const craftText = function(b: BuildRow): string {
      const swap = b.off
        ? teemoStrategy.swapOffClause(st, b.unit, b.off, focus.eclipse)
        : null;
      return craftLine(b.item, b.unitName, swap);
    };
    const reservedGear = sanitizeGear(st.gear);
    const reserveSlot = function(unitId: string, eq: Equip | null | undefined): void {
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
    };
    (built.builds || []).forEach((b, i) => {
      if (!b.have || !teemoStrategy.onSuggestedBoard(st, b.unit))
        return;

      add(craftText(b), i, null, null, teemoStrategy.combineWhy(b.note, b.item, b.unit));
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

      if (!teemoStrategy.onSuggestedBoard(st, p.unit))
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
      const _cb26 = worn(st, p.unit).some((e) => e.kind === "comp" && e.id === p.comp);
      if (_cb26)
        return;

      add(`PLACE ${  full  } on ${  UNIT[p.unit].name}`, null, place, null, teemoStrategy.placeCompWhy(p.comp, p.unit, p.why, st));
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item")
        return;

      const it = ITEM[eq.id];
      if (!it)
        return;

      const dest = teemoStrategy.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || !(st.stars[dest] > 0) || !teemoStrategy.onSuggestedBoard(st, dest))
        return;

      if (holdsTg(virt, dest))
        return;

      if (it.id === "tg"
        ? freeSlots(virt, dest) < 3
        : freeSlots(virt, dest) <= 0)
        return;

      add(`PLACE ${  it.name  } on ${  UNIT[dest].name}`, null, { loot: i, unit: dest }, null,
        teemoStrategy.placeItemWhy(it, dest, st, focus.eclipse));
      reserveSlot(dest, { kind: "item", id: it.id });
    });
    (mistakes || []).forEach((raw) => {
      add(noteText(raw), null, null, noteMove(raw), teemoStrategy.noteWhy(raw));
    });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets
      .hp
      .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }
}
const teemoStrategy = new TeemoStrategy();

registerStrategy("set18", {
  id: "teemo",
  name: "Teemo Reroll",
  rankOrder: teemoStrategy.BOARD_PRIO,
  itemPrio: teemoStrategy.ITEM_PRIO,
  star3: teemoStrategy.STAR3,
  front: teemoStrategy.FRONT,
  tankIds: teemoStrategy.TANK_IDS,
  carryIds: teemoStrategy.CARRY_IDS,
  posFront: teemoStrategy.POS_FRONT,
  posStd: teemoStrategy.POS_STD,
  targetTraits: teemoStrategy.TARGET_TRAITS,
  decide: teemoStrategy.decide,
  suggestBuilds: teemoStrategy.suggestBuilds,
  placementNotes: teemoStrategy.placementNotes,
  itemNotes: teemoStrategy.itemNotes,
  suggestedActions: teemoStrategy.suggestedActions,
  suggestPositions: teemoStrategy.suggestPositions,
  eclipsePlan: teemoStrategy.eclipsePlan,
  hasLunarEmblem: teemoStrategy.hasLunarEmblem,
  relocateDest: teemoStrategy.relocateDest,
  itemDest: teemoStrategy.itemDest,
  saveLine: teemoStrategy.saveLine,
  buyXpLine: teemoStrategy.buyXpLine
});
