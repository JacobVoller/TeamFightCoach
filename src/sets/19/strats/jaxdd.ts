/* Set 19 — JAXDD. Spec: req/set19-jaxdd.md. Guides: req/set19-jaxdd-guides.md.
   Guide: JX-ACADEMY, JX-MOBA-COMP, JX-TFTGUIDES, JX-APEX, JX-ALLGUIDES, JX-METATFTCC, JX-METASRC.
   No pivots and no Contested checkbox (§11). Quest units are gated in jaxdd-strategy.ts. */
class Set19JaxddStrategy extends StrategyBase implements Strategy {
  id = "jaxdd";
  name = "JAXDD";

  /* Fielding order. Guide: JX-ACADEMY. Tempo annie / yunara / katarina stay off the strip.
     Katarina as the Classical unlock body is UNGUIDED: Academy early board is Kennen, Yunara, Annie, Jax. */
  BOARD_PRIO: string[] = ["jax", "nasus", "seraphine", "kennen", "lillia", "ksante", "leona19", "vi", "zeri"];
  ITEM_PRIO: string[] = ["jax", "nasus", "seraphine", "vi", "zeri", "ksante", "leona19", "lillia", "kennen", "tibbers"];
  PRIMARY_HOLDERS: string[] = ["jax", "nasus"];
  STAR3: string[] = ["jax", "nasus", "seraphine", "kennen", "lillia"];
  FRONT: string[] = ["nasus", "ksante", "vi", "lillia", "kennen", "leona19", "tibbers", "annie", "katarina"];
  TANK_IDS: string[] = ["nasus", "ksante", "leona19", "lillia", "kennen", "tibbers", "annie"];
  CARRY_IDS: string[] = ["jax", "seraphine", "vi", "zeri"];
  QUEST_UNIT_IDS: string[] = ["seraphine", "nasus", "tibbers"];
  TANK_COMP_IDS: string[] = ["belt", "cloak"];
  /* Tie order. UNGUIDED: closest component form of JX-ACADEMY item priority. */
  PREFERRED_COMP_ORDER: string[] = ["tear", "sword", "bow", "vest", "belt", "cloak", "rod", "gloves"];
  PREFERRED_HOLDERS: string[] = ["jax", "nasus", "seraphine", "vi", "zeri"];
  DAMAGE_ITEMS: string[] = ["titan", "bt", "shojin", "morello", "void", "ie", "gs", "eon", "qss", "lw", "rb", "db", "sterak", "hoj"];
  TANK_ITEMS: string[] = ["warmog", "visage", "crown", "gargoyle", "steadfast", "claw", "sunfire"];
  /* Never craft these while Zeri is not owned (§4 rule 5). */
  ZERI_LOCKED: string[] = ["ie", "lw"];
  /* Vi first: JX-ACADEMY. Later candidates UNGUIDED as an ordered list (JX-METASRC item table). */
  TG_CANDIDATES: string[] = ["vi", "lillia", "kennen", "ksante"];
  CORE_UNITS: string[] = ["jax", "jax", "jax", "nasus", "nasus", "nasus", "seraphine", "seraphine", "seraphine"];
  CORE_ITEMS: string[] = ["shojin", "titan", "bt", "warmog", "visage", "crown", "morello", "void", "shojin"];
  ITEM_CAP = 3;
  NO_ORDER = 99;
  ROLL_CAP = 3;
  NASUS_ITEMS = 2;
  SUPERSTAR = 4;
  PLAY_REASON = "level 6 slow roll above 50 gold for 3★ Jax, Nasus and Seraphine, then 6 Bodyguard and Vi";

  /* §7. Mirrored JX-ACADEMY goal board. Owner carry-corner rule puts Seraphine at [3,6]. */
  TANK_ORDER: string[] = ["ksante", "nasus", "lillia", "kennen", "leona19", "vi", "tibbers"];
  ANCHOR_HEX: PosCoord = [0, 3];
  FIXED_FRONT: Record<string, PosCoord> = { nasus: [0, 5], kennen: [0, 0], lillia: [0, 1], vi: [0, 2] };
  JAX_HEX: PosCoord = [1, 6];
  LEONA_HEX: PosCoord = [2, 5];
  CARRY_HEX: PosCoord = [3, 6];
  BACK_ORDER: string[] = ["zeri"];
  ROW0_FILL: number[] = [5, 1, 2, 0, 4, 6, 3];
  OVERFLOW_FRONT_COLS: number[] = [5, 1, 2, 0, 4, 6, 3];
  BACK_COLS: number[] = [6, 5, 4, 3, 2, 1, 0];
  BACK_ROW = 3;
  FRONT_ROW = 0;

  BIS: Record<string, { core: string[]; fallback: string[] }> = {
    jax: { core: ["titan", "bt", "shojin"], fallback: ["gs", "eon", "qss"] },
    nasus: { core: ["warmog", "visage", "crown"], fallback: ["gargoyle", "steadfast", "claw"] },
    seraphine: { core: ["morello", "void", "shojin"], fallback: ["blue", "red"] },
    vi: { core: ["tg"], fallback: ["sterak", "bt", "titan"] },
    zeri: { core: ["ie", "shojin"], fallback: ["lw"] },
    ksante: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "tg"] },
    leona19: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "steadfast", "claw"] },
    lillia: { core: ["warmog", "gargoyle", "steadfast"], fallback: ["claw", "visage"] },
    kennen: { core: ["gargoyle", "warmog", "visage"], fallback: ["tg", "crown", "steadfast"] },
    tibbers: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "steadfast", "claw"] }
  };

  /* Guide: JX-ACADEMY, JX-HEXKEY, JX-TFTGUIDES. */
  TARGET_TRAITS: TargetTrait[] = [
    { name: "Bodyguard", ids: ["jax", "nasus", "kennen", "lillia", "ksante", "leona19", "tibbers"], need: 6 },
    { name: "EDM", ids: ["jax", "vi"], need: 2 },
    { name: "Indie", ids: ["seraphine"], need: 1 },
    { name: "Heartsteel", ids: ["ksante"], need: 1 }
  ];

  /* Guide: JX-ACADEMY first eight, then JX-TFTGUIDES, JX-METASRC. */
  AUGMENTS: string[] = [
    "portable-forge", "living-forge", "forged-in-strength", "heroic-grab-bag", "submit-to-the-pit",
    "stats-on-stats", "stats-on-stats-ii", "boxing-lessons", "frontline-foundation", "prismatic-ticket",
    "barons-lair", "trade-sector", "pandoras-bench", "team-building", "partial-ascension", "latent-forge",
    "ascension", "weight-the-worth", "celestial-blessing-iii", "tons-of-stats-gold"
  ];

  saveLine(gold: number, floor: number): string | null {
    const target = Math.min(GOLD_INTEREST, Math.max(0, num(floor, 0)));
    return (!(target > 0) || gold >= target)
      ? null
      : `SAVE to ${target} gold.`;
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
    const tail = noRoll
      ? ". Do not roll"
      : "";
    return (rem <= 0)
      ? `LEVEL up to ${goal}${tail}`
      : (gold >= cost || opts.spendAll || st.interestDisabled)
        ? `BUY XP to level ${goal} (${cost} gold)${tail}`
        : set19JaxddStrategy.saveLine(gold, cost);
  }

  levelOf(st: CoachState): number {
    return Math.min(10, Math.max(3, num(st.level, 3)));
  }

  stageOf(st: CoachState): string {
    return STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
  }

  starsOf(st: CoachState, id: string): number {
    return st.stars[id] || 0;
  }

  owns(st: CoachState, id: string): boolean {
    return (st.stars[id] || 0) > 0;
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }

  hasLunarEmblem(_st: CoachState): boolean {
    return false;
  }

  /* No pivot. UNGUIDED: no fetched guide names a switch off JAXDD. */
  eclipsePlan(_owned: string[], _spat: number, _tear: number, _stage: string, _emblemWorn: boolean): EclipsePlan {
    return null;
  }

  traitCounts(owned: string[]): TraitCountRow[] {
    return set19JaxddStrategy
      .TARGET_TRAITS
      .map((r) => {
        const n = r
          .ids
          .filter((id) => owned.indexOf(id) >= 0)
          .length;
        return { name: r.name, n: n, need: r.need, on: n >= r.need };
      });
  }

  occupiedSlots(st: CoachState, uid: string): number {
    return gearSlots(st, uid)
      .filter((e) => !!e)
      .length;
  }

  isClassical(uid: string): boolean {
    const u = UNIT[uid];
    const traits = u && u.traits;
    return !!(traits && traits.indexOf("Classical") >= 0);
  }

  nasusUnlocked(st: CoachState): boolean {
    const s = set19JaxddStrategy;
    return ownedIds(st.stars).some((id) => s.isClassical(id) && s.occupiedSlots(st, id) >= s.NASUS_ITEMS);
  }

  tibbersUnlocked(st: CoachState): boolean {
    const s = set19JaxddStrategy;
    return s.starsOf(st, "annie") >= 2 && s.occupiedSlots(st, "annie") >= 1;
  }

  threeStarCount(st: CoachState): number {
    return ownedIds(st.stars)
      .filter((id) => (st.stars[id] || 0) >= 3)
      .length;
  }

  bodyguardOnBoard(st: CoachState): number {
    const ids = set19JaxddStrategy.TARGET_TRAITS[0].ids;
    const seen: Record<string, boolean> = {};
    let n = 0;
    (st.placed || []).forEach((p) => {
      if (!p || seen[p.id] || ids.indexOf(p.id) < 0)
        return;

      seen[p.id] = true;
      n += 1;
    });
    return n;
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19JaxddStrategy.BOARD_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id] as PlacedUnit);
  }

  isFront(id: string): boolean {
    if (id === "jax")
      return false;

    const u = UNIT[id];
    const range = u && u.range;
    return typeof range === "number" && range <= 1;
  }

  leadFirst(ids: string[], order: string[]): string[] {
    const s = set19JaxddStrategy;
    return ids
      .slice()
      .sort((a, b) => {
        let pa = order.indexOf(a);
        let pb = order.indexOf(b);
        if (pa < 0)
          pa = s.NO_ORDER;

        if (pb < 0)
          pb = s.NO_ORDER;

        return (pa !== pb)
          ? pa - pb
          : a < b
          ? -1
          : (a > b
            ? 1
            : 0);
      });
  }

  /* §7. Computed from the selected ids. Not looked up from an end-game board. */
  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const s = set19JaxddStrategy;
    const pool = st
      ? ownedPlacedPool(st, placed)
      : (placed || []).slice();
    const selected = st
      ? s.selectForBoard(pool, boardCap(st), s.BOARD_PRIO)
      : pool;
    const byId: Record<string, PlacedUnit> = {};
    selected.forEach((p) => {
      if (p)
        byId[p.id] = p;
    });
    const ids = Object
      .keys(byId)
      .sort();
    const used: Record<string, boolean> = {};
    const placedIds: Record<string, boolean> = {};
    const out: PlacedUnit[] = [];
    function free(row: number, cols: number[]): PosCoord | undefined {
      const col = cols.filter((c) => !used[`${row},${c}`])[0];
      return (col === undefined)
        ? undefined
        : [row, col];
    }
    function put(id: string, pos: PosCoord | undefined): void {
      if (!id || !pos || placedIds[id] || !byId[id])
        return;

      used[`${pos[0]},${pos[1]}`] = true;
      placedIds[id] = true;
      out.push(Object.assign({}, byId[id], { pos: [pos[0], pos[1]] }));
    }

    if (ids.indexOf("jax") >= 0)
      put("jax", s.JAX_HEX);

    const front = ids.filter((id) => s.isFront(id) && !placedIds[id]);
    const tanks = s.leadFirst(front.filter((id) => s
      .TANK_ORDER
      .indexOf(id) >= 0), s.TANK_ORDER);
    const otherMelee = front
      .filter((id) => s
        .TANK_ORDER
        .indexOf(id) < 0)
      .sort();
    const anchor = (ids.indexOf("ksante") >= 0)
      ? "ksante"
      : (tanks[0] || otherMelee[0]);
    if (anchor)
      put(anchor, s.ANCHOR_HEX);

    if (anchor === "ksante") {
      Object
        .keys(s.FIXED_FRONT)
        .forEach((id) => {
          if (ids.indexOf(id) >= 0 && !used[`${s.FIXED_FRONT[id][0]},${s.FIXED_FRONT[id][1]}`])
            put(id, s.FIXED_FRONT[id]);
        });
      if (ids.indexOf("tibbers") >= 0 && ids.indexOf("kennen") < 0 && !used["0,0"])
        put("tibbers", [0, 0]);
    }

    if (ids.indexOf("nasus") >= 0 && !placedIds.nasus) {
      const side: PosCoord = [0, 5];
      put("nasus", used["0,5"]
        ? (free(s.FRONT_ROW, s.ROW0_FILL) || side)
        : side);
    }

    if (ids.indexOf("leona19") >= 0 && ids.indexOf("nasus") >= 0 && ids.indexOf("ksante") >= 0 && !used["2,5"])
      put("leona19", s.LEONA_HEX);

    const restFront = s.leadFirst(front.filter((id) => !placedIds[id]), s.TANK_ORDER);
    restFront.forEach((id) => {
      put(id, free(s.FRONT_ROW, s.ROW0_FILL) || free(2, s.OVERFLOW_FRONT_COLS) || free(1, s.OVERFLOW_FRONT_COLS.filter((c) => c !== 6)));
    });

    const back = ids.filter((id) => !s.isFront(id) && id !== "jax");
    if (back.indexOf("seraphine") >= 0)
      put("seraphine", s.CARRY_HEX);

    if (back.indexOf("zeri") >= 0)
      put("zeri", (back.indexOf("seraphine") >= 0 && !used["3,5"])
        ? [3, 5]
        : s.CARRY_HEX);

    if (back.indexOf("seraphine") < 0 && back.indexOf("zeri") < 0) {
      const top = s.leadFirst(back, s.BACK_ORDER)[0];
      if (top)
        put(top, s.CARRY_HEX);
    }

    const restBack = s.leadFirst(back.filter((id) => !placedIds[id]), s.BACK_ORDER);
    restBack.forEach((id) => {
      put(id, free(s.BACK_ROW, s.BACK_COLS) || free(2, s.BACK_COLS));
    });
    return out;
  }

  placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes {
    const s = set19JaxddStrategy;
    const byId: Record<string, PlacedUnit | undefined> = {};
    placed.forEach((p) => { byId[p.id] = p; });
    const notes: string[] = [];
    const bad: Record<string, boolean> = {};
    const cap = typeof st === "number"
      ? Math.max(3, num(st, 3))
      : boardCap(st);
    const idealById: Record<string, PlacedUnit | undefined> = {};
    const full = (typeof st === "object" && st)
      ? st
      : null;

    if (full) {
      s
        .suggestPositions(placed, full)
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

    placed.forEach((p) => {
      const known = !!UNIT[p.id] && !bad[p.id];
      const backUnit = known && !s.isFront(p.id) && p.id !== "jax";
      if (!backUnit || p.pos[0] !== s.FRONT_ROW)
        return;

      notes.push(`MOVE ${UNIT[p.id].name} to the back row`);
      bad[p.id] = true;
    });
    placed.forEach((p) => {
      const known = !!UNIT[p.id] && !bad[p.id];
      const frontUnit = known && p.id !== "jax" && s.isFront(p.id);
      if (!frontUnit || p.pos[0] !== s.BACK_ROW)
        return;

      notes.push(`MOVE ${UNIT[p.id].name} to the front row`);
      bad[p.id] = true;
    });
    placed.forEach((p) => {
      if (!UNIT[p.id] || bad[p.id] || p.id !== "jax")
        return;

      if (p.pos[0] === 0 || p.pos[0] === 3) {
        notes.push("MOVE Jax to row 2, column 7");
        bad[p.id] = true;
      }

    });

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

  bisOf(uid: string, st?: CoachState): string[] {
    return set19JaxddStrategy
      .coreOf(uid, st)
      .concat(set19JaxddStrategy.fallbackOf(uid, st));
  }

  /* Emblem worn: core is morello, void and shojin leads the fallbacks. Guide: JX-ACADEMY. */
  coreOf(uid: string, st?: CoachState): string[] {
    const s = set19JaxddStrategy;
    if (uid === "seraphine" && st && (s.wearsItem(st, uid, "s19-bodyguard") || s.wearsItem(st, uid, "s19-kda")))
      return ["morello", "void"];

    const row = s.BIS[uid];
    return row
      ? row
        .core
        .slice()
      : [];
  }

  fallbackOf(uid: string, st?: CoachState): string[] {
    const s = set19JaxddStrategy;
    if (uid === "seraphine" && st && (s.wearsItem(st, uid, "s19-bodyguard") || s.wearsItem(st, uid, "s19-kda")))
      return ["shojin", "blue", "red"];

    const row = s.BIS[uid];
    return row
      ? row
        .fallback
        .slice()
      : [];
  }

  lists(uid: string, iid: string, st?: CoachState): boolean {
    return set19JaxddStrategy
      .bisOf(uid, st)
      .indexOf(iid) >= 0;
  }

  unitLine(uid: string): string {
    const s = set19JaxddStrategy;
    return (s
      .CARRY_IDS
      .indexOf(uid) >= 0)
      ? "damage"
      : (s
        .TANK_IDS
        .indexOf(uid) >= 0)
        ? "tank"
        : "";
  }

  itemLine(iid: string): string {
    const s = set19JaxddStrategy;
    return (s
      .DAMAGE_ITEMS
      .indexOf(iid) >= 0)
      ? "damage"
      : (s
        .TANK_ITEMS
        .indexOf(iid) >= 0)
        ? "tank"
        : "";
  }

  holderOrder(uid: string): number {
    const s = set19JaxddStrategy;
    const at = s
      .ITEM_PRIO
      .indexOf(uid);
    return at >= 0
      ? at
      : s.NO_ORDER;
  }

  wearsItem(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const planned = (virt && virt[uid]) || [];
    const onUnit = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
    return onUnit || planned.indexOf(iid) >= 0;
  }

  itemTotal(st: CoachState, uid: string, virt?: Record<string, string[]>): number {
    const planned = (virt && virt[uid]) || [];
    const onUnit = worn(st, uid)
      .filter((e) => e.kind === "item")
      .length;
    return onUnit + planned.length;
  }

  wearsAll(st: CoachState, uid: string, ids: string[]): boolean {
    return ids.every((iid) => set19JaxddStrategy.wearsItem(st, uid, iid));
  }

  holderGate(st: CoachState, uid: string): boolean {
    const s = set19JaxddStrategy;
    return s.BIS[uid] !== undefined && s.owns(st, uid) && s.onBoard(st, uid) && !holdsTg(st, uid);
  }

  blockedByPrimary(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19JaxddStrategy;
    const line = s.itemLine(iid);
    const prim = (line === "damage")
      ? "jax"
      : "nasus";
    if (uid === prim)
      return false;

    /* Rule 8: a benched Jax or Nasus still blocks his items from other units. */
    if (s.owns(st, prim) && !s.onBoard(st, prim) && s.lists(prim, iid, st) && !s.wearsItem(st, prim, iid, virt))
      return true;

    if (!s.owns(st, prim) || !s.onBoard(st, prim))
      return false;

    const canUse = s.lists(prim, iid, st) && !s.wearsItem(st, prim, iid, virt);
    return canUse && s.itemTotal(st, prim, virt) < s.ITEM_CAP;
  }

  holderAllowed(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19JaxddStrategy;
    if (!s.holderGate(st, uid) || s.wearsItem(st, uid, iid, virt) || !s.lists(uid, iid, st))
      return false;

    if (iid === "tg")
      return s
        .TG_CANDIDATES
        .indexOf(uid) >= 0;

    if (s.unitLine(uid) !== s.itemLine(iid))
      return false;

    if (s
      .ZERI_LOCKED
      .indexOf(iid) >= 0 && !s.owns(st, "zeri"))
      return false;

    const tempTank = (uid === "lillia" || uid === "kennen") && s.itemLine(iid) === "tank";
    if (!s.owns(st, "nasus") && s.itemLine(iid) === "tank" && !tempTank)
      return false;

    const nasusLive = s.owns(st, "nasus") && s.onBoard(st, "nasus");
    const nasusWants = nasusLive && s.lists("nasus", iid, st) && !s.wearsItem(st, "nasus", iid, virt);
    if (tempTank && nasusWants)
      return false;

    const jaxOpen = s.owns(st, "jax") && s.itemTotal(st, "jax", virt) < s.ITEM_CAP;
    const jaxWants = jaxOpen && s.lists("jax", iid, st) && !s.wearsItem(st, "jax", iid, virt);
    const viBlocked = uid === "vi" && jaxWants;
    const primary = s
      .PRIMARY_HOLDERS
      .indexOf(uid) >= 0;
    const tempOpen = tempTank && !s.owns(st, "nasus");
    return viBlocked
      ? false
      : primary
      ? true
      : tempOpen
      ? true
      : !s.blockedByPrimary(st, uid, iid, virt);
  }

  emblemHolder(st: CoachState, claimed: ClaimMap, emblemId: string): boolean {
    const s = set19JaxddStrategy;
    const seraReady = s.owns(st, "seraphine") && s.onBoard(st, "seraphine") && !claimed.seraphine;
    const slotFree = freeSlots(st, "seraphine") > 0 && !s.wearsItem(st, "seraphine", emblemId);
    const kdaBlocked = emblemId === "s19-kda" && s.wearsItem(st, "seraphine", "s19-bodyguard");
    return seraReady && slotFree && !kdaBlocked;
  }

  tgDest(st: CoachState, claimed: ClaimMap): string | null {
    const s = set19JaxddStrategy;
    const ready = s
      .TG_CANDIDATES
      .filter((id) => {
      return id && !claimed[id] && s.owns(st, id) && s.onBoard(st, id) && freeSlots(st, id) >= GEAR_SLOTS && !holdsTg(st, id);
    });
    return ready[0] || null;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    const s = set19JaxddStrategy;
    claimed = claimed || {};
    if (!it)
      return null;

    if (it.emblem) {
      const bodyguard = it.id === "s19-bodyguard" && s.emblemHolder(st, claimed, "s19-bodyguard");
      const kdaReady = it.id === "s19-kda" && s.emblemHolder(st, claimed, "s19-kda");
      const kdaFree = kdaReady && !s.wearsItem(st, "seraphine", "s19-bodyguard");
      return (bodyguard || kdaFree)
        ? "seraphine"
        : null;
    }

    if (it.id === "tg")
      return s.tgDest(st, claimed);

    const ok = function(id: string): boolean {
      return id !== fromId && !claimed[id] && freeSlots(st, id) > 0 && s.holderAllowed(st, id, it.id);
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    return set19JaxddStrategy.itemDest(it, fromId, st, eclipse, claimed);
  }

  moveTarget(st: CoachState, fromId: string, iid: string, claimed: ClaimMap, virt?: Record<string, string[]>): string | null {
    const s = set19JaxddStrategy;
    const copies = worn(st, fromId)
      .filter((e) => e.kind === "item" && e.id === iid)
      .length;
    if (copies >= 2)
      return null;

    const fromLists = s.lists(fromId, iid, st);
    const fromOrder = s.holderOrder(fromId);
    const ok = function(id: string): boolean {
      const earlier = s.holderOrder(id) < fromOrder;
      const higher = earlier || !fromLists;
      const offPrimary = (fromId === "jax" || fromId === "nasus") && s.holderOrder(id) > fromOrder;
      const free = freeSlots(st, id) > 0;
      return id !== fromId && !claimed[id] && higher && !offPrimary && free && s.holderAllowed(st, id, iid, virt);
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  orderLines(st: CoachState): string[] {
    const s = set19JaxddStrategy;
    const level = s.levelOf(st);
    const stage = s.stageOf(st);
    const jax3 = s.starsOf(st, "jax") >= 3;
    const lines: string[] = [];

    if (!stageGe(stage, "2-3") && level <= 3)
      lines.push("ORDER: Do not buy XP before 2-3 (keep 10+ gold at 2-1)");

    if (!s.owns(st, "seraphine") && !stageGe(stage, "2-4"))
      lines.push("ORDER: Unlock Seraphine — 4 rerolls before the 2-4 carousel");

    if (!s.owns(st, "nasus") && !s.nasusUnlocked(st))
      lines.push("ORDER: Unlock Nasus — put 2 items on a Classical champion");

    if (!s.owns(st, "nasus") && s.nasusUnlocked(st))
      lines.push("ORDER: Unlock Nasus — unlocked, buy from shop");

    if (level <= 3)
      lines.push("ORDER: Level 4 at 2-3 (20+ gold)");

    if (level === 4)
      lines.push("ORDER: Level 5 at 3-1 (30+ gold)");

    if (level === 5)
      lines.push("ORDER: Level 6 at 3-2");

    if (level === 6 && stageGe(stage, "3-2") && !stageGe(stage, "4-6"))
      lines.push("ORDER: Stage 3 at level 6 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)");

    if (level === 6 && !stageGe(stage, "4-5") && !jax3)
      lines.push("ORDER: Level 7 once Jax is 3★ — until then stay at 6 and only roll gold above 50");

    if (level === 6 && !stageGe(stage, "4-5") && jax3)
      lines.push("ORDER: Level 7 — Jax is 3★");

    if (level === 6 && stageGe(stage, "4-5"))
      lines.push("ORDER: Level 7 by 4-5 — level deadline beats unfinished 3★ units");

    if (!s.owns(st, "tibbers") && s.owns(st, "annie") && !s.tibbersUnlocked(st))
      lines.push("ORDER: Unlock Tibbers — 2-star Annie holding 1 item");

    if (!s.owns(st, "tibbers") && s.tibbersUnlocked(st))
      lines.push("ORDER: Unlock Tibbers — unlocked, buy from shop");

    if (level === 7)
      lines.push("ORDER: Level 8 at 5-2");

    if (level === 8)
      lines.push("ORDER: Level 9 at 6-5 — add Zeri");

    return lines;
  }

  buildLines(st: CoachState): string[] {
    const s = set19JaxddStrategy;
    const lines: string[] = [];
    if (s.owns(st, "jax") && !s.wearsAll(st, "jax", ["titan", "bt", "shojin"]))
      lines.push("BUILD Jax: Titan's Resolve, Bloodthirster, Spear of Shojin.");

    if (s.owns(st, "nasus") && !s.wearsAll(st, "nasus", ["warmog", "visage", "crown"]))
      lines.push("BUILD Nasus: Warmog's Armor, Spirit Visage, Crownguard.");

    const seraEmblem = s.wearsItem(st, "seraphine", "s19-bodyguard") || s.wearsItem(st, "seraphine", "s19-kda");
    if (s.owns(st, "seraphine") && !seraEmblem && !s.wearsAll(st, "seraphine", ["morello", "void", "shojin"]))
      lines.push("BUILD Seraphine: Morellonomicon, Void Staff, Spear of Shojin.");

    if (s.owns(st, "seraphine") && seraEmblem && !s.wearsAll(st, "seraphine", ["morello", "void"]))
      lines.push("BUILD Seraphine: Morellonomicon, Void Staff.");

    return lines;
  }

  starLines(st: CoachState): string[] {
    const s = set19JaxddStrategy;
    const lines: string[] = [];
    const n = s.threeStarCount(st);
    /* Trait is guided. Exact sentence is UNGUIDED. Guide: JX-ACADEMY, JX-NINJA-SERA. */
    if (s.owns(st, "seraphine") && n < s.SUPERSTAR)
      lines.push(`STRATEGY: Superstar needs 4 different 3-star champions (now ${n}). One of Kennen or Lillia is enough.`);

    /* Stage 4-1 trigger is UNGUIDED. Advice is JX-ACADEMY stage 4. */
    const core = s.starsOf(st, "jax") >= 3 && s.starsOf(st, "nasus") >= 3 && s.starsOf(st, "seraphine") >= 3;
    const last = s.starsOf(st, "kennen") < 3 && s.starsOf(st, "lillia") < 3;
    const late = stageGe(s.stageOf(st), "4-1") && s.owns(st, "seraphine");
    const thin = core && last && s.bodyguardOnBoard(st) < 6;
    if (late && thin)
      lines.push("STRATEGY: Kennen or Lillia 3-star is too far — stop chasing the last 3-star and field 6 Bodyguard");

    return lines;
  }

  spendAll(st: CoachState): boolean {
    const hp = Math.max(0, Math.min(HP_FULL, num(st.hp, HP_FULL)));
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const hpCut = allIn
      ? HP_ALLIN_CUT
      : late
        ? HP_LATE_CUT
        : HP_CRITICAL;
    return allIn || hp < hpCut;
  }

  levelGoal(st: CoachState): number | null {
    const s = set19JaxddStrategy;
    const level = s.levelOf(st);
    const stage = s.stageOf(st);
    const spend = s.spendAll(st);
    const jax3 = s.starsOf(st, "jax") >= 3;
    return (level < 4 && (stageGe(stage, "2-3") || spend))
      ? 4
      : (level < 5 && (stageGe(stage, "3-1") || spend))
      ? 5
      : (level < 6 && (stageGe(stage, "3-2") || spend))
      ? 6
      : (level < 7 && (jax3 || stageGe(stage, "4-5") || spend))
      ? 7
      : (level < 8 && stageGe(stage, "5-2"))
      ? 8
      : (level < 9 && stageGe(stage, "6-5"))
      ? 9
      : null;
  }

  /* 50-gold floor at level 7. UNGUIDED beyond slow-roll language attached to level 6. */
  rollNames(st: CoachState): string[] {
    const s = set19JaxddStrategy;
    const names: string[] = [];
    s
      .STAR3
      .forEach((id) => {
      if (names.length >= s.ROLL_CAP || !s.owns(st, id) || s.starsOf(st, id) >= 3)
        return;

      names.push(UNIT[id].name);
    });
    return names;
  }

  nameList(names: string[]): string {
    return (names.length <= 1)
      ? names.join("")
      : `${names
        .slice(0, -1)
        .join(", ")} and ${names[names.length - 1]}`;
  }

  decide(st: CoachState): DecideResult {
    const s = set19JaxddStrategy;
    const level = s.levelOf(st);
    const gold = Math.max(0, num(st.gold, 0));
    const hp = Math.max(0, Math.min(HP_FULL, num(st.hp, HP_FULL)));
    const stage = s.stageOf(st);
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const hpCut = allIn
      ? HP_ALLIN_CUT
      : late
        ? HP_LATE_CUT
        : HP_CRITICAL;
    const bleed = hp < hpCut;
    const spend = allIn || bleed;
    const noInterest = !!st.interestDisabled;
    const traits = s.traitCounts(ownedIds(st.stars));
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
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean) as string[];
      if (lobby)
        body = body.filter((line) => line.indexOf("SAVE ") !== 0);

      const hpLine = hpPressure();
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      const head = lobby
        ? [lobby].concat(body)
        : body;
      const notes = s
        .buildLines(st)
        .concat(s.starLines(st), s.orderLines(st));
      return {
        action: action,
        reasons: head.concat(notes),
        eclipse: null,
        traits: traits,
        play: [{ unit: "jax", reason: s.PLAY_REASON }]
      };
    }

    const goal = s.levelGoal(st);

    if (goal) {
      const line = s.buyXpLine(st, goal, { spendAll: spend, noRoll: true });
      const leveling = !!line && (line.indexOf("BUY XP") === 0 || line.indexOf("LEVEL") === 0);
      return pack(leveling
        ? "LEVEL"
        : (noInterest
          ? "LEVEL"
          : "HOLD"), [line]);
    }

    const names = s.rollNames(st);
    const rollLevel = level === 6 || level === 7;
    const rollGold = spend
      ? gold > 0
      : gold > GOLD_INTEREST;
    const rollLine = (!rollLevel || !stageGe(stage, "3-2") || !names.length || !rollGold)
      ? null
      : (spend
        ? `ROLL for 3★ ${s.nameList(names)}. Spend all gold`
        : `ROLL above 50 gold for 3★ ${s.nameList(names)}. Stop at 50`);
    const stay6 = level === 6 && !stageGe(stage, "4-5") && s.starsOf(st, "jax") < 3;
    if (stay6)
      return pack("STAY", ["STAY at level 6. Hold XP until Jax is 3-star", rollLine]);

    const saveWindow = (level === 3 || level === 4 || level === 5) && !stageGe(stage, "3-2");

    if (saveWindow) {
      if (noInterest)
        return pack("LEVEL", ["Level up toward the next level gate in the table below. Do not SAVE."]);

      const next = nextInterest(gold);
      if (next && gold < next)
        return pack("HOLD", [s.saveLine(gold, next)]);
    }

    return (rollLine)
      ? pack("ROLL", [rollLine])
      : (level >= 8)
      ? pack("HOLD", ["Play the board"])
      : pack("HOLD", []);
  }

  guidanceNeeds(st: CoachState): GuidanceNeed[] {
    const s = set19JaxddStrategy;
    const out: GuidanceNeed[] = [];
    s
      .PREFERRED_HOLDERS
      .forEach((uid) => {
      if (s.itemTotal(st, uid) >= s.ITEM_CAP)
        return;

      const live = function(iid: string): boolean {
        return (uid === "jax")
          ? true
          : (uid === "nasus")
          ? iid === "warmog" || s.owns(st, "nasus")
          : s.owns(st, uid);
      };
      const covered = function(iid: string): boolean {
        const wornHere = s.wearsItem(st, uid, iid);
        const tempNasus = uid === "nasus" && (s.wearsItem(st, "lillia", iid) || s.wearsItem(st, "kennen", iid));
        return wornHere || tempNasus;
      };
      const push = function(ids: string[], tier: 0 | 1): void {
        ids.forEach((iid) => {
          if (!live(iid) || covered(iid))
            return;

          out.push({ unitId: uid, itemId: iid, tier: tier });
        });
      };
      push(s.coreOf(uid, st), 0);
      push(s.fallbackOf(uid, st), 1);
    });
    return out;
  }

  preferredComponentIds(st: CoachState, limit?: number): string[] {
    const s = set19JaxddStrategy;
    const n = Math.max(1, Math.min(8, limit == null
      ? 5
      : limit));
    const hand: CompBag = Object.assign({}, st.comps);
    activeUnits().forEach((u) => {
      worn(st, u.id).forEach((e) => {
        if (e.kind === "comp")
          hand[e.id] = (hand[e.id] || 0) + 1;
      });
    });
    const lootItems: Record<string, number> = {};
    sanitizeLoot(st.loot).forEach((eq) => {
      if (!eq)
        return;

      if (eq.kind === "comp")
        hand[eq.id] = (hand[eq.id] || 0) + 1;
      else if (eq.kind === "item")
        lootItems[eq.id] = (lootItems[eq.id] || 0) + 1;
    });
    const want: string[] = [];
    const order = s.PREFERRED_COMP_ORDER;
    const byOrder = function(a: string, b: string): number {
      return order.indexOf(a) - order.indexOf(b);
    };
    function counts(uid: string, iid: string, asCore: boolean): boolean {
      const listed = asCore
        ? s
          .coreOf(uid, st)
          .indexOf(iid) >= 0
        : s
          .fallbackOf(uid, st)
          .indexOf(iid) >= 0;
      const live = s.owns(st, uid) || uid === "jax" || (uid === "nasus" && iid === "warmog");
      if (!listed || !live || s.itemTotal(st, uid) >= s.ITEM_CAP || s.wearsItem(st, uid, iid))
        return false;

      if (uid === "nasus" && (s.wearsItem(st, "lillia", iid) || s.wearsItem(st, "kennen", iid)))
        return false;

      if ((lootItems[iid] || 0) > 0) {
        lootItems[iid] -= 1;
        return false;
      }

      return true;
    }
    function score(uid: string, iid: string, asCore: boolean): void {
      const it = ITEM[iid];
      const rec = it && (recipeOf(it) || { a: it.a, b: it.b });
      if (!rec || !counts(uid, iid, asCore))
        return;

      const a = rec.a;
      const b = rec.b;
      const haveA = (hand[a] || 0) > 0;
      const haveB = (hand[b] || 0) > 0 && (a !== b || (hand[a] || 0) > 1);

      if (haveA && haveB) {
        hand[a] -= 1;
        hand[b] -= 1;
        return;
      }

      const missing = (haveA)
        ? [b]
        : (haveB)
          ? [a]
          : [a, b].sort(byOrder);
      if (haveA)
        hand[a] -= 1;

      if (haveB && !haveA)
        hand[b] -= 1;

      missing.forEach((c) => {
        if (c && want.indexOf(c) < 0)
          want.push(c);
      });
    }
    for (let i = 0; i < s
      .CORE_UNITS
      .length; i++)
      score(s.CORE_UNITS[i], s.CORE_ITEMS[i], true);

    if (!want.length) {
      s
        .PREFERRED_HOLDERS
        .forEach((uid) => {
        s
          .fallbackOf(uid, st)
          .forEach((iid) => { score(uid, iid, false); });
      });
    }

    return want.slice(0, n);
  }

  combinesInto(a: string, b: string): string | null {
    return set19AutoCombine.combinesInto(a, b);
  }

  wouldAutoCombine(compId: string, resident: string[]): boolean {
    return set19AutoCombine.wouldAutoCombine(compId, resident);
  }

  residentComps(st: HasGear, uid: string, pending?: Record<string, string[]> | null): string[] {
    return set19AutoCombine.residentComps(st, uid, pending);
  }

  bestHolder(compId: string, st: CoachState, slots: SlotMap | null | undefined, virt: Record<string, string[]>, pending?: Record<string, string[]> | null): string | null {
    const s = set19JaxddStrategy;
    function holdsComp(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    function wants(uid: string, ids: string[]): boolean {
      return ids.some((iid) => {
        const it = ITEM[iid];
        const hit = !!it && !it.emblem && (it.a === compId || it.b === compId);
        return hit && s.holderAllowed(st, uid, iid, virt);
      });
    }
    function open(uid: string): boolean {
      const room = slots
        ? (slots[uid] || 0) > 0
        : freeSlots(st, uid) > 0;
      return s.holderGate(st, uid) && !holdsComp(uid) && room && !s.wouldAutoCombine(compId, s.residentComps(st, uid, pending));
    }
    const core = s.ITEM_PRIO.filter((uid) => open(uid) && wants(uid, s.coreOf(uid, st)))[0];
    return core || s.ITEM_PRIO.filter((uid) => open(uid) && wants(uid, s.fallbackOf(uid, st)))[0] || null;
  }

  suggestBuilds(st: CoachState, _eclipse: EclipsePlan): SuggestBuildsResult {
    const s = set19JaxddStrategy;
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
    const slots: SlotMap = {};
    activeUnits().forEach((u) => { slots[u.id] = freeSlots(st, u.id); });
    const planned: Record<string, string[]> = {};
    const builds: BuildRow[] = [];
    function looseCount(compId: string): number {
      let wornN = 0;
      activeUnits().forEach((u) => { wornN += wornPool[u.id][compId] || 0; });
      return (pool[compId] || 0) - wornN;
    }
    function takeOne(compId: string, prefer: string | null): string | null | false {
      const preferHasComp = !!(prefer && wornPool[prefer] && (wornPool[prefer][compId] || 0) > 0);

      if (preferHasComp) {
        wornPool[prefer][compId] -= 1;
        pool[compId] -= 1;
        return prefer;
      }

      const roster = activeUnits();
      for (let i = 0; i < roster.length; i++) {
        const id = roster[i].id;

        if ((wornPool[id][compId] || 0) > 0) {
          wornPool[id][compId] -= 1;
          pool[compId] -= 1;
          return id;
        }

      }

      if ((pool[compId] || 0) <= 0 || looseCount(compId) <= 0)
        return false;

      pool[compId] -= 1;
      return null;
    }
    function give(uid: string, item: ItemDef, note: string): boolean {
      if (!item || !UNIT[uid])
        return false;

      if (item.emblem || !item.a || !item.b)
        return false;

      if (s
        .ZERI_LOCKED
        .indexOf(item.id) >= 0 && !s.owns(st, "zeri"))
        return false;

      if (!s.holderAllowed(st, uid, item.id, planned) || !canMake(pool, item.a, item.b))
        return false;

      const snapPool = Object.assign({}, pool);
      const snapWorn: Record<string, CompBag> = {};
      activeUnits().forEach((u) => { snapWorn[u.id] = Object.assign({}, wornPool[u.id]); });
      const snapSlots = Object.assign({}, slots);
      const srcA = takeOne(item.a, uid);
      const srcB = takeOne(item.b, uid);

      if (srcA === false || srcB === false) {
        pool = snapPool;
        wornPool = snapWorn;
        Object
          .keys(snapSlots)
          .forEach((id) => { slots[id] = snapSlots[id]; });
        return false;
      }

      const replaced = (srcA === uid
        ? 1
        : 0) + (srcB === uid
        ? 1
        : 0);
      const need = replaced > 0
        ? 0
        : 1;

      if ((slots[uid] || 0) < need) {
        pool = snapPool;
        wornPool = snapWorn;
        Object
          .keys(snapSlots)
          .forEach((id) => { slots[id] = snapSlots[id]; });
        return false;
      }

      if (srcA && srcA !== uid)
        slots[srcA] = (slots[srcA] || 0) + 1;

      if (srcB && srcB !== uid)
        slots[srcB] = (slots[srcB] || 0) + 1;

      slots[uid] = (slots[uid] || 0) - (1 - replaced);
      planned[uid] = (planned[uid] || []).concat([item.id]);
      builds.push({ unit: uid, unitName: UNIT[uid].name, have: s.owns(st, uid), item: item, note: note, off: null });
      return true;
    }

    function craftEmblem(a: string, b: string, itemId: string, note: string): void {
      const ready = s.owns(st, "seraphine") && s.onBoard(st, "seraphine") && !s.wearsItem(st, "seraphine", itemId)
        && !(itemId === "s19-kda" && s.wearsItem(st, "seraphine", "s19-bodyguard"));
      if (!canMake(pool, a, b) || !ready || (slots.seraphine || 0) <= 0)
        return;

      const snapPool = Object.assign({}, pool);
      const snapWorn: Record<string, CompBag> = {};
      activeUnits().forEach((u) => { snapWorn[u.id] = Object.assign({}, wornPool[u.id]); });
      const srcA = takeOne(a, "seraphine");
      const srcB = takeOne(b, "seraphine");

      if (srcA === false || srcB === false) {
        pool = snapPool;
        wornPool = snapWorn;
        return;
      }

      slots.seraphine = (slots.seraphine || 0) - 1;
      builds.push({
        unit: "seraphine",
        unitName: UNIT
          .seraphine
          .name,
        have: true,
        item: ITEM[itemId],
        note: note,
        off: null
      });
    }

    /* Bodyguard Emblem first. Holder Seraphine is UNGUIDED. Guide: JX-ACADEMY mainItem. */
    craftEmblem("pan", "vest", "s19-bodyguard", "Bodyguard Emblem");
    const madeBodyguard = builds.some((b) => {
      const item = b.item;
      return !!(item && item.id === "s19-bodyguard");
    });
    if (!madeBodyguard)
      craftEmblem("spatula", "rod", "s19-kda", "K/DA Emblem");

    s
      .ITEM_PRIO
      .forEach((uid) => {
      s
        .coreOf(uid, st)
        .forEach((iid) => {
          const it = ITEM[iid];
          if (it)
            give(uid, it, `${UNIT[uid].name} #${s
              .bisOf(uid, st)
              .indexOf(iid) + 1}`);
        });
    });
    const coreOpen = s
      .ITEM_PRIO
      .some((uid) => {
      const room = (slots[uid] || 0) > 0;
      return room && s
        .coreOf(uid, st)
        .some((iid) => s.holderAllowed(st, uid, iid, planned));
    });

    if (!coreOpen) {
      s
        .ITEM_PRIO
        .forEach((uid) => {
        s
          .fallbackOf(uid, st)
          .forEach((iid) => {
            const it = ITEM[iid];
            if (it)
              give(uid, it, `${UNIT[uid].name} #${s
                .bisOf(uid, st)
                .indexOf(iid) + 1}`);
          });
      });
    }

    const places: PlaceRow[] = [];
    const pendingComps: Record<string, string[]> = {};
    function addPlace(compId: string, unitId: string | null | undefined, lootIndex?: number): void {
      const known = !!compId && !!unitId && !!UNIT[unitId];
      const room = !!unitId && s.holderGate(st, unitId) && (slots[unitId] || 0) > 0;
      if (!known || !room)
        return;

      const onUnit = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      const dup = places.some((p) => p.comp === compId);
      if (onUnit || dup || s.wouldAutoCombine(compId, s.residentComps(st, unitId, pendingComps)))
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      pendingComps[unitId] = (pendingComps[unitId] || []).concat([compId]);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    COMP8.forEach((c) => {
      if (pool[c] > 0)
        addPlace(c, s.bestHolder(c, st, slots, planned, pendingComps));
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (eq && eq.kind === "comp")
        addPlace(eq.id, s.bestHolder(eq.id, st, slots, planned, pendingComps), i);
    });
    return { builds: builds, places: places, pickLine: null };
  }

  itemMovePlan(st: CoachState): Array<{ from: string; to: string; item: string }> {
    const s = set19JaxddStrategy;
    const found: Array<{ from: string; item: string; key: number[] }> = [];
    activeUnits().forEach((u) => {
      if (!s.owns(st, u.id))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id])
          return;

        const it = ITEM[e.id];
        if (it.emblem || it.role === "SPECIAL" || it.id === "tg")
          return;

        const first = s.moveTarget(st, u.id, it.id, {});
        if (!first)
          return;

        found.push({
          from: u.id,
          item: it.id,
          key: [s.holderOrder(first), s
            .bisOf(first, st)
            .indexOf(it.id), s.holderOrder(u.id)]
        });
      });
    });
    found.sort((a, b) => (a.key[0] - b.key[0]) || (a.key[1] - b.key[1]) || (a.key[2] - b.key[2]));
    const plan: Array<{ from: string; to: string; item: string }> = [];
    const claimed: ClaimMap = {};
    const moved: Record<string, boolean> = {};
    const virt: Record<string, string[]> = {};
    found.forEach((c) => {
      if (moved[c.item])
        return;

      const dest = s.moveTarget(st, c.from, c.item, claimed, virt);
      if (!dest)
        return;

      moved[c.item] = true;
      virt[dest] = (virt[dest] || []).concat(c.item);
      if (freeSlots(st, dest) - virt[dest].length <= 0)
        claimed[dest] = true;

      plan.push({ from: c.from, to: dest, item: c.item });
    });
    return plan;
  }

  itemNameList(ids: string[]): string {
    const names = ids.map((iid) => ITEM[iid].name);
    return (names.length <= 1)
      ? names.join("")
      : `${names
        .slice(0, -1)
        .join(", ")} and ${names[names.length - 1]}`;
  }

  reforgerAdvice(plan: Array<{ from: string; to: string; item: string }>, have: number): CoachNote[] {
    const s = set19JaxddStrategy;
    const groups: Array<{ from: string; to: string; items: string[] }> = [];
    plan.forEach((p) => {
      const g = groups.filter((x) => x.from === p.from && x.to === p.to)[0];
      if (g)
        g
          .items
          .push(p.item);
      else
        groups.push({ from: p.from, to: p.to, items: [p.item] });
    });
    return groups.map((g) => ({
      text: `STRATEGY: Move ${s.itemNameList(g.items)} from ${UNIT[g.from].name} to ${UNIT[g.to].name} as soon as you get ${have < 1
        ? "a"
        : "another"} Reforger`,
      why: have < 1
        ? "needs a Reforger, you have 0"
        : "needs another Reforger"
    }));
  }

  itemNotes(st: CoachState): CoachNote[] {
    const s = set19JaxddStrategy;
    const have = Math.max(0, Math.floor(num(st.reforger, 0)));
    const plan = s.itemMovePlan(st);
    const notes: CoachNote[] = plan
      .slice(0, have)
      .map((p) => ({
        text: `MOVE ${ITEM[p.item].name} off ${UNIT[p.from].name} onto ${UNIT[p.to].name}`,
        why: "better holder",
        move: { kind: "item" as const, from: p.from, to: p.to, item: p.item }
      }));
    return notes.concat(s.reforgerAdvice(plan.slice(have), have));
  }

  holderBlock(st: CoachState, virt: CoachState, uid: string, iids: string[], compId: string | null): string | null {
    const s = set19JaxddStrategy;
    const who = UNIT[uid].name;
    const open = iids.filter((iid) => s.holderAllowed(st, uid, iid));

    if (!open.length) {
      const have = iids.filter((iid) => s.wearsItem(st, uid, iid))[0];
      return have
        ? `${who} already has ${ITEM[have].name}`
        : `${who} has no free slot`;
    }

    if (freeSlots(virt, uid) <= 0)
      return `${who} has no free slot`;

    if (compId) {
      const clash = s
        .residentComps(virt, uid)
        .filter((r) => s.combinesInto(compId, r) != null)[0];

      if (clash) {
        const made = ITEM[String(s.combinesInto(compId, clash))];
        const madeName = made
          ? made.name
          : "an unintended item";
        return `${who} holds ${compFull(clash)}, would auto-combine into ${madeName}`;
      }

    }

    return null;
  }

  holdTarget(st: CoachState, compId: string | null, itemId: string | null): { item: ItemDef; unit: string } | null {
    const s = set19JaxddStrategy;
    const hits: Array<{ item: ItemDef; unit: string; rank: number }> = [];
    s
      .ITEM_PRIO
      .forEach((uid) => {
      if (!UNIT[uid])
        return;

      s
        .bisOf(uid, st)
        .forEach((iid) => {
          const row = ITEM[iid];
          const locked = s
            .ZERI_LOCKED
            .indexOf(iid) >= 0 && !s.owns(st, "zeri");
          const wants = compId
            ? (!!row && (row.a === compId || row.b === compId))
            : iid === itemId;
          const skip = !row || row.emblem || locked;
          if (skip || !wants || s.wearsItem(st, uid, iid))
            return;

          const onBoard = s.holderGate(st, uid);
          const rank = !onBoard
            ? 1
            : (freeSlots(st, uid) > 0)
              ? 0
              : 2;
          hits.push({ item: row, unit: uid, rank: rank });
        });
    });
    const best = hits.filter((h) => h.rank === 0)[0] || hits.filter((h) => h.rank === 1)[0] || hits[0];
    return best
      ? { item: best.item, unit: best.unit }
      : null;
  }

  holdWhy(st: CoachState, virt: CoachState, compId: string | null, itemId: string | null): string {
    const s = set19JaxddStrategy;
    const blocker = s.holdBlocker(st, virt, compId, itemId);
    const target = s.holdTarget(st, compId, itemId);
    const bare = !target || !blocker || blocker.indexOf("for ") === 0 || blocker.indexOf("no use yet") === 0;
    const named = !!blocker && (blocker.indexOf("no unit") === 0 || blocker.indexOf("no Vi") === 0);
    const waiting = !!blocker && (blocker.indexOf("Zeri is not") === 0 || blocker.indexOf("waiting for Nasus") === 0 || blocker.indexOf("Seraphine is not") === 0);
    if (bare || named || waiting)
      return blocker;

    const itemName = target
      .item
      .name;
    const unitName = UNIT[target.unit].name;
    return `for ${itemName} on ${unitName} — ${blocker}`;
  }

  holdBlocker(st: CoachState, virt: CoachState, compId: string | null, itemId: string | null): string {
    const s = set19JaxddStrategy;
    const it = itemId
      ? ITEM[itemId]
      : null;

    if (it && it.emblem) {
      return (it.id !== "s19-bodyguard" && it.id !== "s19-kda")
        ? `no use yet — this comp only uses the Bodyguard Emblem and the K/DA Emblem, keep the ${it.name} for another comp`
        : (!s.owns(st, "seraphine") || !s.onBoard(st, "seraphine"))
        ? "for Bodyguard Emblem on Seraphine — Seraphine is not on your board yet"
        : "for Bodyguard Emblem on Seraphine — Seraphine has no free slot";
    }

    if (it && it.id === "tg")
      return s.tgHoldWhy(st);

    if (compId === "pan" || compId === "spatula")
      return (!s.owns(st, "seraphine") || !s.onBoard(st, "seraphine"))
        ? "for Bodyguard Emblem on Seraphine — Seraphine is not on your board yet"
        : "for Bodyguard Emblem on Seraphine — Seraphine has no free slot";

    const anyHolder = s
      .ITEM_PRIO
      .some((uid) => s.holderGate(st, uid));
    if (!anyHolder)
      return "no unit that can carry items is on your board yet";

    const tankPiece = !!compId && s
      .TANK_COMP_IDS
      .indexOf(compId) >= 0;
    const lilliaFull = s.owns(st, "lillia") && s.itemTotal(st, "lillia") >= s.ITEM_CAP;
    const kennenFull = s.owns(st, "kennen") && s.itemTotal(st, "kennen") >= s.ITEM_CAP;
    const lilliaClosed = lilliaFull || !s.owns(st, "lillia");
    const kennenClosed = kennenFull || !s.owns(st, "kennen");
    const tanksClosed = lilliaClosed && kennenClosed;
    if (tankPiece && !s.owns(st, "nasus") && tanksClosed)
      return "waiting for Nasus";

    const zeriItem = itemId === "ie" || itemId === "lw";
    const gloveHalf = compId === "gloves" && !s.owns(st, "zeri");
    const swordHalf = gloveHalf && (st
      .comps
      .sword || 0) > 0;
    const bowHalf = gloveHalf && (st
      .comps
      .bow || 0) > 0;
    const looseZeri = zeriItem && !s.owns(st, "zeri");
    if ((looseZeri || swordHalf || bowHalf) && !s.holdTarget(st, compId, itemId))
      return "Zeri is not on your board yet";

    const target = s.holdTarget(st, compId, itemId);

    if (target && s.holderGate(st, target.unit)) {
      const block = s.holderBlock(st, virt, target.unit, [target
        .item
        .id], compId);
      return block || "no valid holder yet — keep it for the next BiS item";
    }

    if (target) {
      const who = UNIT[target.unit].name;
      return (s.owns(st, target.unit) || s
        .QUEST_UNIT_IDS
        .indexOf(target.unit) >= 0)
        ? `${who} is not on your board yet`
        : `waiting for ${who}`;
    }

    return compId
      ? "no use yet — no BiS item for your current holders uses it"
      : "no valid holder yet — keep it for the next BiS item";
  }

  tgWhy(st: CoachState, dest: string): string {
    const s = set19JaxddStrategy;
    const onBoard = s
      .TG_CANDIDATES
      .filter((id) => s.owns(st, id) && s.onBoard(st, id));
    const ready = onBoard.filter((id) => freeSlots(st, id) >= GEAR_SLOTS && !holdsTg(st, id));
    if (ready.length > 1 && ready[0] === dest)
      return `${GEAR_SLOTS} empty slots`;

    if (ready.length === 1 && onBoard.length === 1)
      return `only carrier with ${GEAR_SLOTS} empty slots`;

    const first = onBoard[0];
    const filled = first
      ? GEAR_SLOTS - freeSlots(st, first)
      : 0;
    const firstName = first
      ? UNIT[first].name
      : "Vi";
    return `${UNIT[dest].name} is the next carrier with ${GEAR_SLOTS} empty slots — ${firstName} has ${filled} of ${GEAR_SLOTS} slots filled`;
  }

  tgHoldWhy(st: CoachState): string {
    const s = set19JaxddStrategy;
    const onBoard = s
      .TG_CANDIDATES
      .filter((id) => s.owns(st, id) && s.onBoard(st, id));
    if (!onBoard.length)
      return "no Vi, Lillia, Kennen or K'Sante on your board";

    const first = onBoard[0];
    const filled = GEAR_SLOTS - freeSlots(st, first);
    return `no unit has ${GEAR_SLOTS} free slots — ${UNIT[first].name} has ${filled} of ${GEAR_SLOTS} slots filled`;
  }

  suggestedActions(
    st: CoachState,
    focus: DecideResult,
    spots: PlacementNotes,
    mistakes: CoachNote[],
    built: SuggestBuildsResult
  ): SuggestedAction[] {
    const s = set19JaxddStrategy;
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
        : (/^BENCH\b/.test(t) || /^MOVE .+ to (the )?(front|back) row/.test(t) || /^MOVE .+ to row \d/.test(t) || /^PLACE .+ on the board$/.test(t))
          ? "board"
          : (/^MOVE .+ off .+ onto /.test(t) || /^REMOVE /.test(t))
            ? "items"
            : (craft != null || place || /^COMBINE\b/.test(t) || /^PLACE\b/.test(t))
              ? "craft"
              : (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t) || /^Play the board/i.test(t) || /^STAY\b/.test(t))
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
      buckets[classify(text || "", craft, place)].push({
        text: text,
        craft: craft == null
          ? null
          : craft,
        place: place || null,
        move: move || null,
        why: why
          ? String(why).trim()
          : null
      });
    }
    const reservedGear = sanitizeGear(st.gear);
    const accounted: Record<string, number> = {};
    function cover(key: string): void {
      accounted[key] = (accounted[key] || 0) + 1;
    }
    function reserveSlot(unitId: string, eq: Equip | null | undefined): void {
      const row = reservedGear[unitId];
      if (!row || !eq)
        return;

      const empty = row.indexOf(null);
      if (empty >= 0)
        row[empty] = eq;
    }
    (built.builds || []).forEach((b, i) => {
      if (!b.have || !s.onBoard(st, b.unit))
        return;

      add(craftLine(b.item, b.unitName, null), i, null, null, b.note);

      if (b.item && b
        .item
        .a && b
        .item
        .b) {
        cover(`comp:${b
          .item
          .a}`);
        cover(`comp:${b
          .item
          .b}`);
        reserveSlot(b.unit, { kind: "item", id: b
          .item
          .id });
      }

    });
    (built.places || []).forEach((p) => {
      if (!p.unit || !s.holderGate(st, p.unit) || freeSlots(st, p.unit) <= 0)
        return;

      const onUnit = worn(st, p.unit).some((e) => e.kind === "comp" && e.id === p.comp);
      const resident = (reservedGear[p.unit] || [])
        .filter((e): e is Equip => !!e && e.kind === "comp")
        .map((e) => e.id);
      if (onUnit || s.wouldAutoCombine(p.comp, resident))
        return;

      const fromBench = (st.comps[p.comp] || 0) > 0;
      const fromLoot = p.loot != null;
      if (!fromBench && !fromLoot)
        return;

      const place = fromLoot
        ? { loot: p.loot, unit: p.unit }
        : { comp: p.comp, unit: p.unit };
      add(`PLACE ${compFull(p.comp)} on ${UNIT[p.unit].name}`, null, place, null, p.why || null);
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
      cover(`comp:${p.comp}`);
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item" || !ITEM[eq.id])
        return;

      const it = ITEM[eq.id];
      const dest = s.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || freeSlots(virt, dest) <= 0)
        return;

      const why = it.id === "tg"
        ? s.tgWhy(virt, dest)
        : null;
      add(`PLACE ${it.name} on ${UNIT[dest].name}`, null, { loot: i, unit: dest }, null, why);
      reserveSlot(dest, { kind: "item", id: it.id });
      cover(`item:${it.id}`);
    });
    const benchPieces: Array<{ kind: "comp" | "item"; id: string; copies: number }> = [];
    function benchPiece(kind: "comp" | "item", id: string, copies: number): void {
      const row = benchPieces.filter((p) => p.kind === kind && p.id === id)[0];
      if (row)
        row.copies += copies;
      else
        benchPieces.push({ kind: kind, id: id, copies: copies });
    }
    COMPS.forEach((c) => {
      if ((st.comps[c.id] || 0) > 0)
        benchPiece("comp", c.id, st.comps[c.id]);
    });
    sanitizeLoot(st.loot).forEach((eq) => {
      if (eq && (eq.kind === "comp" || ITEM[eq.id]))
        benchPiece(eq.kind, eq.id, 1);
    });
    benchPieces.forEach((piece) => {
      const spare = piece.copies - (accounted[`${piece.kind}:${piece.id}`] || 0);
      if (spare <= 0)
        return;

      const isComp = piece.kind === "comp";
      const label = isComp
        ? compFull(piece.id)
        : ITEM[piece.id].name;
      const reason = s.holdWhy(st, virt, isComp
        ? piece.id
        : null, isComp
        ? null
        : piece.id);
      const covered = spare < piece.copies;
      add(`HOLD ${label} on bench`, null, null, null, covered
        ? `extra copy — ${reason}`
        : reason);
    });
    (mistakes || []).forEach((raw) => { add(noteText(raw), null, null, noteMove(raw), noteWhy(raw)); });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets
      .hp
      .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }

  rankAugments(_st: CoachState): string[] {
    return set19JaxddStrategy
      .AUGMENTS
      .slice();
  }
}

const set19JaxddStrategy = new Set19JaxddStrategy();

registerStrategy("set19", {
  id: "jaxdd",
  name: "JAXDD",
  hideableOrderPatterns: ["^\\s*ORDER:\\s*Unlock Seraphine\\b"],
  rankOrder: set19JaxddStrategy.BOARD_PRIO,
  itemPrio: set19JaxddStrategy.ITEM_PRIO,
  star3: set19JaxddStrategy.STAR3,
  front: set19JaxddStrategy.FRONT,
  tankIds: set19JaxddStrategy.TANK_IDS,
  carryIds: set19JaxddStrategy.CARRY_IDS,
  targetTraits: set19JaxddStrategy.TARGET_TRAITS,
  decide: set19JaxddStrategy.decide,
  suggestBuilds: set19JaxddStrategy.suggestBuilds,
  placementNotes: set19JaxddStrategy.placementNotes,
  itemNotes: set19JaxddStrategy.itemNotes,
  suggestedActions: set19JaxddStrategy.suggestedActions,
  suggestPositions: set19JaxddStrategy.suggestPositions,
  eclipsePlan: set19JaxddStrategy.eclipsePlan,
  hasLunarEmblem: set19JaxddStrategy.hasLunarEmblem,
  relocateDest: set19JaxddStrategy.relocateDest,
  itemDest: set19JaxddStrategy.itemDest,
  saveLine: set19JaxddStrategy.saveLine,
  buyXpLine: set19JaxddStrategy.buyXpLine,
  preferredComponentIds: set19JaxddStrategy.preferredComponentIds,
  guidanceNeeds: set19JaxddStrategy.guidanceNeeds,
  rankAugments: set19JaxddStrategy.rankAugments,
  artifacts: [
    { name: "Dawncore", icon: "../assets/artifact-generic.png", holder: "Jax", note: "TFT Academy alt build and Mobalytics SeraGuards artifact list." },
    { name: "Lich Bane", icon: "../assets/artifact-generic.png", holder: "Jax", note: "Same two sources; Academy pairs it with Dawncore on a 2★ Jax." },
    { name: "Blighting Jewel", icon: "../assets/artifact-generic.png", holder: "Jax", note: "Mobalytics SeraGuards; Academy does not list it." }
  ]
});
