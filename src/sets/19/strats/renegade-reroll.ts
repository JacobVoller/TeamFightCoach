/* Set 19 — Renegade Reroll. Spec: req/set19-renegade-reroll.md. Guides: req/set19-renegade-reroll-guides.md.
   Guide: RR-ACADEMY, RR-MOBA-DUET, RR-MOBA-RR, RR-APEX, RR-TFTBUILD, RR-TFTFLOW, RR-HEXKEY, RR-CODEX.
   No pivots and no Contested checkbox (§11). Quest units are gated in renegade-reroll-strategy.ts. */
class Set19RenegadeRerollStrategy extends StrategyBase implements Strategy {
  id = "renegade-reroll";
  name = "Renegade Reroll";

  /* Fielding order. Guide: RR-ACADEMY final board, then cap units, then RR-TFTBUILD and RR-MOBA-DUET tempo. */
  BOARD_PRIO: string[] = ["qiyana", "gragas", "evelynn", "kennen", "ekko", "ksante", "aurora", "graves", "pyke", "akalitd", "samira", "illaoi", "lillia", "neeko"];
  ITEM_PRIO: string[] = ["qiyana", "evelynn", "gragas", "graves", "aurora", "ksante", "ekko", "kennen", "pyke", "akalitd", "illaoi", "samira", "lillia"];
  PRIMARY_HOLDERS: string[] = ["qiyana", "evelynn", "gragas"];
  STAR3: string[] = ["qiyana", "gragas", "evelynn"];
  /* Ekko is listed for role. Guide: RR-ACADEMY. Evelynn is range 1 but stands behind Qiyana, so she is not in FRONT. */
  FRONT: string[] = ["qiyana", "gragas", "kennen", "ekko", "ksante", "pyke", "akalitd", "illaoi", "lillia", "neeko"];
  TANK_IDS: string[] = ["gragas", "kennen", "ekko", "ksante", "illaoi", "lillia"];
  CARRY_IDS: string[] = ["qiyana", "evelynn", "aurora", "graves", "pyke", "akalitd", "samira"];
  QUEST_UNIT_IDS: string[] = ["evelynn", "samira", "pyke", "akalitd"];
  /* Vest is tank-line. UNGUIDED: Edge of Night also uses vest; the item algorithm still crafts Edge of Night for Qiyana. */
  TANK_COMP_IDS: string[] = ["belt", "cloak", "vest"];
  /* Tie order after the Academy carousel. UNGUIDED: rod, tear, cloak, belt. Guide: RR-ACADEMY carousel. */
  PREFERRED_COMP_ORDER: string[] = ["gloves", "sword", "bow", "rod", "tear", "vest", "cloak", "belt"];
  PREFERRED_HOLDERS: string[] = ["qiyana", "evelynn", "gragas", "graves", "aurora"];
  DAMAGE_ITEMS: string[] = ["hoj", "eon", "db", "jg", "dcap", "nashor", "flail", "morello", "ie", "lw", "gs", "sterak", "rb", "blue", "arch", "void", "gb", "bt", "red", "shojin", "qss", "kraken"];
  TANK_ITEMS: string[] = ["gargoyle", "visage", "crown", "even", "spark", "sunfire", "warmog", "steadfast", "claw", "bramble", "vow", "helm"];
  /* Guide: RR-ACADEMY. Graves is the only Thief's Gloves carrier. */
  TG_CANDIDATES: string[] = ["graves"];
  TEMP_TANKS: string[] = ["kennen", "illaoi", "lillia"];
  CORE_UNITS: string[] = ["qiyana", "qiyana", "qiyana", "evelynn", "evelynn", "evelynn", "gragas", "gragas", "gragas"];
  CORE_ITEMS: string[] = ["hoj", "eon", "db", "jg", "dcap", "hoj", "gargoyle", "visage", "crown"];
  ITEM_CAP = 3;
  NO_ORDER = 99;
  ROLL_CAP = 3;
  EVE_NEED = 3;
  SAMIRA_ITEMS = 2;
  PLAY_QIYANA = "level 6 slow roll above 50 gold for 3★ Qiyana and Gragas, then Evelynn";
  /* PLAY reasons. UNGUIDED: exact wording. Guide: RR-ACADEMY. */
  PLAY_GRAGAS = "3★ tank for the level 6 slow roll";
  PLAY_EVELYNN = "second carry; 3★ at level 7";

  /* §7. Academy boardIndex as row * 7 + col, row 0 front. Guide: RR-ACADEMY, RR-MOBA-RR.
     Samira, Illaoi, Lillia and Neeko hexes are UNGUIDED. */
  GOAL_HEX: Record<string, PosCoord> = {
    qiyana: [0, 0],
    gragas: [0, 1],
    ksante: [0, 6],
    kennen: [1, 6],
    evelynn: [2, 0],
    graves: [3, 0],
    aurora: [3, 1],
    ekko: [3, 6],
    pyke: [0, 6],
    akalitd: [1, 6],
    samira: [3, 2],
    illaoi: [0, 2],
    lillia: [0, 3],
    neeko: [3, 3]
  };
  /* Fill order when a hex is taken. UNGUIDED. */
  FILL_COLS: number[] = [0, 1, 6, 2, 5, 3, 4];

  BIS: Record<string, { core: string[]; fallback: string[] }> = {
    qiyana: { core: ["hoj", "eon", "db"], fallback: ["hoj", "ie", "sterak"] },
    evelynn: { core: ["jg", "dcap", "hoj"], fallback: ["nashor", "flail"] },
    gragas: { core: ["gargoyle", "visage", "crown"], fallback: ["even", "spark", "sunfire"] },
    graves: { core: ["tg"], fallback: ["hoj", "sterak"] },
    aurora: { core: ["morello"], fallback: [] },
    /* Leftover tank trios. UNGUIDED as specific lists; they receive tank items only after Gragas is full. */
    ksante: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown"] },
    ekko: { core: ["even", "spark", "sunfire"], fallback: ["gargoyle", "visage"] },
    kennen: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown"] },
    illaoi: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown"] },
    lillia: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown"] },
    pyke: { core: [], fallback: [] },
    akalitd: { core: [], fallback: [] },
    samira: { core: [], fallback: [] }
  };

  /* Guide: RR-ACADEMY, RR-NINJA-RENEGADE, RR-NINJA-TD. K/DA need 2 is UNGUIDED as a panel target. */
  TARGET_TRAITS: TargetTrait[] = [
    { name: "Renegade", ids: ["qiyana", "samira", "evelynn", "aurora", "graves", "pyke"], need: 4 },
    { name: "True Damage", ids: ["kennen", "qiyana", "ekko", "akalitd"], need: 3 },
    { name: "Bodyguard", ids: ["kennen", "ksante", "lillia"], need: 2 },
    { name: "Juggernaut", ids: ["gragas", "ekko"], need: 2 },
    { name: "K/DA", ids: ["gragas", "evelynn", "lillia", "neeko"], need: 2 },
    { name: "Heartsteel", ids: ["ksante"], need: 1 }
  ];

  /* Guide: RR-ACADEMY augment list. DA_RadiantRelic maps to radiant-relics. */
  AUGMENTS: string[] = [
    "high-rolling", "marksman-apprentice", "trade-sector", "solo-plate",
    "renegade-circlet", "renegade-crown", "all-that-shimmers", "radiant-relics"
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
        : set19RenegadeRerollStrategy.saveLine(gold, cost);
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

  /* No pivot. Guide: no fetched guide names a switch off Renegade Reroll. */
  eclipsePlan(_owned: string[], _spat: number, _tear: number, _stage: string, _emblemWorn: boolean): EclipsePlan {
    return null;
  }

  traitCounts(owned: string[], extra?: TraitBonus | null): TraitCountRow[] {
    extra = extra || {};
    return set19RenegadeRerollStrategy
      .TARGET_TRAITS
      .map((r) => {
        const n = r
          .ids
          .filter((id) => owned.indexOf(id) >= 0)
          .length + (extra[r.name] || 0);
        return { name: r.name, n: n, need: r.need, on: n >= r.need };
      });
  }

  /* Emblem on a unit that already has the trait adds no stack. Guide: RR-HEXKEY emblem breakpoints. */
  emblemBonus(st: CoachState): TraitBonus {
    const extra: TraitBonus = {};
    activeUnits().forEach((u) => {
      if (!set19RenegadeRerollStrategy.onBoard(st, u.id))
        return;

      worn(st, u.id).forEach((e) => {
        const it = e.kind === "item"
          ? ITEM[e.id]
          : null;
        const trait = it && it.trait;
        if (!trait || set19RenegadeRerollStrategy.hasTrait(u.id, trait))
          return;

        extra[trait] = (extra[trait] || 0) + 1;
      });
    });
    return extra;
  }

  occupiedItems(st: CoachState, uid: string): number {
    return worn(st, uid)
      .filter((e) => e.kind === "item")
      .length;
  }

  hasTrait(uid: string, trait: string): boolean {
    const u = UNIT[uid];
    const traits = u && u.traits;
    return !!(traits && traits.indexOf(trait) >= 0);
  }

  /* Evelynn unlock counts owned units, not only the board. UNGUIDED: counting bench units. Guide: RR-NINJA-UNITS. */
  evelynnUnlockCount(st: CoachState): number {
    const s = set19RenegadeRerollStrategy;
    return ownedIds(st.stars)
      .filter((id) => s.hasTrait(id, "K/DA") || s.hasTrait(id, "Renegade"))
      .length;
  }

  evelynnUnlocked(st: CoachState): boolean {
    return set19RenegadeRerollStrategy.evelynnUnlockCount(st) >= set19RenegadeRerollStrategy.EVE_NEED;
  }

  /* Guide: RR-NINJA-SAMIRA, RR-TFTBUILD. */
  samiraUnlocked(st: CoachState): boolean {
    const s = set19RenegadeRerollStrategy;
    return ownedIds(st.stars).some((id) => {
      const tagged = s.hasTrait(id, "Classical") || s.hasTrait(id, "Renegade") || s.hasTrait(id, "Trickshot");
      return tagged && s.occupiedItems(st, id) >= s.SAMIRA_ITEMS;
    });
  }

  bothTwoCostThree(st: CoachState): boolean {
    const s = set19RenegadeRerollStrategy;
    return s.starsOf(st, "qiyana") >= 3 && s.starsOf(st, "gragas") >= 3;
  }

  boardPrefer(st: CoachState | null | undefined, cap: number): string[] {
    const s = set19RenegadeRerollStrategy;
    let order = s
      .BOARD_PRIO
      .slice();
    if (!st)
      return order;

    /* Level 5 keeps Lillia until Evelynn is owned. Guide: RR-TFTBUILD. */

    if (cap <= 5 && !s.owns(st, "evelynn")) {
      order = order.filter((id) => id !== "lillia");
      const at = order.indexOf("ekko");
      order.splice(at >= 0
        ? at + 1
        : order.length, 0, "lillia");
    }

    /* Level 7 seventh unit. UNGUIDED as a single named unit. Guide: RR-HEXKEY Aurora at 8; spec adds Graves if owned. */

    if (cap === 7) {
      order = ["qiyana", "gragas", "evelynn", "kennen", "ekko", "ksante", "graves", "samira", "aurora", "pyke", "akalitd", "illaoi", "lillia", "neeko"];
    }

    return order;
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[], st?: CoachState | null): PlacedUnit[] {
    const s = set19RenegadeRerollStrategy;
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const stars = st
      ? st.stars
      : {};
    const q3 = ((byId.qiyana && byId
      .qiyana
      .stars) || stars.qiyana || 0) >= 3;
    const g3 = ((byId.gragas && byId
      .gragas
      .stars) || stars.gragas || 0) >= 3;
    /* Pyke replaces K'Sante only after both 2-cost 3★s. Guide: RR-TFTFLOW, RR-ACADEMY. */
    const dropKsante = cap >= 9 && !!byId.pyke && q3 && g3;
    /* Akali replaces Kennen. Guide: RR-ACADEMY. */
    const dropKennen = cap >= 9 && !!byId.akalitd;
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || s.BOARD_PRIO)
      .filter((id) => !(dropKsante && id === "ksante") && !(dropKennen && id === "kennen"));
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id] as PlacedUnit);
  }

  /* Front for placement notes is the goal row, because Academy parks Evelynn and Ekko behind the front. */
  isFront(id: string): boolean {
    const hex = set19RenegadeRerollStrategy.GOAL_HEX[id];
    if (hex)
      return hex[0] === 0;

    const u = UNIT[id];
    const range = u && u.range;
    return typeof range === "number" && range <= 1;
  }

  leadFirst(ids: string[], order: string[]): string[] {
    const s = set19RenegadeRerollStrategy;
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

  goalOf(id: string, qiyanaSelected: boolean): PosCoord | null {
    const s = set19RenegadeRerollStrategy;
    if (id === "qiyana")
      return [0, 0];

    if (id === "gragas")
      return qiyanaSelected
        ? [0, 1]
        : [0, 0];

    const hex = s.GOAL_HEX[id];
    return hex
      ? [hex[0], hex[1]]
      : null;
  }

  /* §7. Computed from the selected ids. Not looked up from an end-game board. */
  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const s = set19RenegadeRerollStrategy;
    const pool = st
      ? ownedPlacedPool(st, placed)
      : (placed || []).slice();
    const cap = st
      ? boardCap(st)
      : pool.length;
    const selected = st
      ? s.selectForBoard(pool, cap, s.boardPrefer(st, cap), st)
      : pool;
    const byId: Record<string, PlacedUnit> = {};
    selected.forEach((p) => {
      if (p)
        byId[p.id] = p;
    });
    const ids = s.leadFirst(Object.keys(byId), s.BOARD_PRIO);
    const used: Record<string, boolean> = {};
    const placedIds: Record<string, boolean> = {};
    const out: PlacedUnit[] = [];
    const qiyanaSelected = ids.indexOf("qiyana") >= 0;
    function freeOn(row: number): PosCoord | undefined {
      const col = s.FILL_COLS.filter((c) => !used[`${row},${c}`])[0];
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
    function fallback(id: string, row: number): PosCoord | undefined {
      const towardBack = !s.isFront(id);
      const hit = freeOn(row);
      if (hit)
        return hit;

      if (towardBack) {
        for (let r = row + 1; r <= 3; r++) {
          const next = freeOn(r);
          if (next)
            return next;
        }
      } else {
        for (let r = row - 1; r >= 0; r--) {
          const next = freeOn(r);
          if (next)
            return next;
        }
      }

      for (let r = 0; r <= 3; r++) {
        const next = freeOn(r);
        if (next)
          return next;
      }

      return undefined;
    }

    ids.forEach((id) => {
      const want = s.goalOf(id, qiyanaSelected);

      if (want && !used[`${want[0]},${want[1]}`]) {
        put(id, want);
        return;
      }

      const row = want
        ? want[0]
        : (s.isFront(id)
          ? 0
          : 3);
      put(id, fallback(id, row));
    });
    return out;
  }

  placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes {
    const s = set19RenegadeRerollStrategy;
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

    const drop = placed.filter((p) => full && !idealById[p.id]);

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
      if (!UNIT[p.id] || bad[p.id] || p.id !== "qiyana")
        return;

      if (p.pos[0] !== 0) {
        notes.push("MOVE Qiyana to the front row");
        bad[p.id] = true;
      }

    });
    placed.forEach((p) => {
      if (!UNIT[p.id] || bad[p.id] || p.id !== "evelynn" || !byId.qiyana)
        return;

      if (p.pos[0] !== 2 || p.pos[1] !== 0) {
        notes.push("MOVE Evelynn to row 3, column 1");
        bad[p.id] = true;
      }

    });
    placed.forEach((p) => {
      const q = byId.qiyana;
      const g = byId.gragas;
      if (!q || !g || bad.gragas || p.id !== "gragas")
        return;

      const adj = coach
        .board
        .areAdj(q.pos, g.pos);

      if (g.pos[0] !== 0 || !adj) {
        notes.push("MOVE Gragas next to Qiyana on the front row");
        bad.gragas = true;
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
    return set19RenegadeRerollStrategy
      .coreOf(uid, st)
      .concat(set19RenegadeRerollStrategy.fallbackOf(uid, st));
  }

  coreOf(uid: string, _st?: CoachState): string[] {
    const row = set19RenegadeRerollStrategy.BIS[uid];
    return row
      ? row
        .core
        .slice()
      : [];
  }

  fallbackOf(uid: string, _st?: CoachState): string[] {
    const row = set19RenegadeRerollStrategy.BIS[uid];
    return row
      ? row
        .fallback
        .slice()
      : [];
  }

  lists(uid: string, iid: string, st?: CoachState): boolean {
    return set19RenegadeRerollStrategy
      .bisOf(uid, st)
      .indexOf(iid) >= 0;
  }

  unitLine(uid: string): string {
    const s = set19RenegadeRerollStrategy;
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
    const s = set19RenegadeRerollStrategy;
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
    const s = set19RenegadeRerollStrategy;
    const at = s
      .ITEM_PRIO
      .indexOf(uid);
    return at >= 0
      ? at
      : s.NO_ORDER;
  }

  copyCap(uid: string, iid: string): number {
    return (uid === "qiyana" && iid === "hoj")
      ? 2
      : 1;
  }

  /* First HoJ copies go to every board holder that lists Hand of Justice. Qiyana takes a second copy only after that.
     Guide: RR-ACADEMY Evelynn core HoJ; RR-HEXKEY / RR-CODEX second HoJ on Qiyana as fallback. */
  otherHojHolderOpen(st: CoachState, virt?: Record<string, string[]>): boolean {
    const s = set19RenegadeRerollStrategy;
    return s
      .ITEM_PRIO
      .some((id) => {
        return id !== "qiyana" && id !== "neeko" && s.lists(id, "hoj", st) && s.holderGate(st, id)
          && s.copyCount(st, id, "hoj", virt) < 1 && s.itemTotal(st, id, virt) < s.ITEM_CAP && !holdsTg(st, id);
      });
  }

  copyCapNow(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): number {
    const s = set19RenegadeRerollStrategy;
    return (uid === "qiyana" && iid === "hoj" && s.otherHojHolderOpen(st, virt))
      ? 1
      : s.copyCap(uid, iid);
  }

  copyCount(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): number {
    const planned = (virt && virt[uid]) || [];
    const onUnit = worn(st, uid)
      .filter((e) => e.kind === "item" && e.id === iid)
      .length;
    const extra = planned
      .filter((id) => id === iid)
      .length;
    return onUnit + extra;
  }

  wearsItem(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    return set19RenegadeRerollStrategy.copyCount(st, uid, iid, virt) > 0;
  }

  itemTotal(st: CoachState, uid: string, virt?: Record<string, string[]>): number {
    const planned = (virt && virt[uid]) || [];
    const onUnit = worn(st, uid)
      .filter((e) => e.kind === "item")
      .length;
    return onUnit + planned.length;
  }

  wearsAll(st: CoachState, uid: string, ids: string[]): boolean {
    return ids.every((iid) => set19RenegadeRerollStrategy.wearsItem(st, uid, iid));
  }

  holderGate(st: CoachState, uid: string): boolean {
    const s = set19RenegadeRerollStrategy;
    const known = uid !== "neeko" && s.BIS[uid] !== undefined;
    const ready = s.owns(st, uid) && s.onBoard(st, uid) && !holdsTg(st, uid);
    return known && ready;
  }

  primaryWants(st: CoachState, prim: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19RenegadeRerollStrategy;
    return (!s.owns(st, prim) || !s.lists(prim, iid, st))
      ? false
      : (s.copyCount(st, prim, iid, virt) >= s.copyCapNow(st, prim, iid, virt))
      ? false
      : s.itemTotal(st, prim, virt) < s.ITEM_CAP;
  }

  blockedByPrimary(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19RenegadeRerollStrategy;
    const line = s.itemLine(iid);
    const prims = (line === "damage")
      ? ["qiyana", "evelynn"]
      : (line === "tank")
        ? ["gragas"]
        : [];
    return prims.some((prim) => prim !== uid && s.primaryWants(st, prim, iid, virt));
  }

  holderAllowed(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19RenegadeRerollStrategy;
    if (uid === "neeko" || !s.holderGate(st, uid) || !s.lists(uid, iid, st))
      return false;

    if (s.copyCount(st, uid, iid, virt) >= s.copyCapNow(st, uid, iid, virt))
      return false;

    if (iid === "tg")
      return uid === "graves" && freeSlots(st, uid) >= GEAR_SLOTS;

    if (s.unitLine(uid) !== s.itemLine(iid))
      return false;

    const tempTank = s
      .TEMP_TANKS
      .indexOf(uid) >= 0 && s.itemLine(iid) === "tank";
    if (!s.owns(st, "gragas") && s.itemLine(iid) === "tank" && !tempTank)
      return false;

    const gragasWants = s.owns(st, "gragas") && s.lists("gragas", iid, st) && s.copyCount(st, "gragas", iid, virt) < 1;
    if (tempTank && gragasWants)
      return false;

    const primary = s
      .PRIMARY_HOLDERS
      .indexOf(uid) >= 0;
    const tempOpen = tempTank && !s.owns(st, "gragas");
    return primary
      ? true
      : tempOpen
      ? true
      : !s.blockedByPrimary(st, uid, iid, virt);
  }

  /* Emblem only adds a stack on a unit that does not already have the trait. Prefer frontliners so carries keep item slots.
     Guide: RR-HEXKEY Renegade 3 to 4, K/DA 2 to 3, Prodigy 1 to 2. UNGUIDED: exact holder order. */
  emblemHolder(st: CoachState, claimed: ClaimMap, emblemId: string): string | null {
    const s = set19RenegadeRerollStrategy;
    const it = ITEM[emblemId];
    const trait = it && it.trait;
    if (!trait)
      return null;

    const order = ["kennen", "ksante", "ekko", "gragas", "illaoi", "lillia", "aurora", "graves", "pyke", "akalitd", "samira", "evelynn", "qiyana"];
    const hit = order.filter((id) => {
      return !claimed[id] && id !== "neeko" && s.owns(st, id) && s.onBoard(st, id) && freeSlots(st, id) > 0
        && !holdsTg(st, id) && !s.hasTrait(id, trait) && !s.wearsItem(st, id, emblemId);
    })[0];
    return hit || null;
  }

  tgDest(st: CoachState, claimed: ClaimMap): string | null {
    const s = set19RenegadeRerollStrategy;
    const ready = s
      .TG_CANDIDATES
      .filter((id) => {
      return id && !claimed[id] && s.owns(st, id) && s.onBoard(st, id) && freeSlots(st, id) >= GEAR_SLOTS && !holdsTg(st, id);
    });
    return ready[0] || null;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    const s = set19RenegadeRerollStrategy;
    claimed = claimed || {};
    if (!it)
      return null;

    if (it.emblem)
      return s.emblemHolder(st, claimed, it.id);

    if (it.id === "tg")
      return s.tgDest(st, claimed);

    const ok = function(id: string): boolean {
      return id !== fromId && id !== "neeko" && !claimed[id] && freeSlots(st, id) > 0 && s.holderAllowed(st, id, it.id);
    };
    return s.ITEM_PRIO.filter(ok)[0] || s.leftoverDest(st, it, fromId, claimed);
  }

  /* Completed items that no BiS holder can take still go on a matching-line unit with a free slot.
     UNGUIDED: slam leftover Bloodthirster / Rageblade for combat value instead of leaving them on the bench. */
  leftoverDest(st: CoachState, it: ItemDef, fromId: string | null, claimed: ClaimMap): string | null {
    const s = set19RenegadeRerollStrategy;
    if (!it || it.emblem || it.id === "tg" || it.role === "SPECIAL")
      return null;

    const line = s.itemLine(it.id) || ((it.role === "TANK")
      ? "tank"
      : (it.role === "CARRY")
        ? "damage"
        : "");
    if (!line)
      return null;

    const ok = function(id: string): boolean {
      return id !== fromId && id !== "neeko" && !claimed[id] && s.holderGate(st, id) && freeSlots(st, id) > 0
        && !holdsTg(st, id) && s.unitLine(id) === line;
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    return set19RenegadeRerollStrategy.itemDest(it, fromId, st, eclipse, claimed);
  }

  moveTarget(st: CoachState, fromId: string, iid: string, claimed: ClaimMap, virt?: Record<string, string[]>): string | null {
    const s = set19RenegadeRerollStrategy;
    const fromLists = s.lists(fromId, iid, st);
    const fromOrder = s.holderOrder(fromId);
    const primaryFrom = s
      .PRIMARY_HOLDERS
      .indexOf(fromId) >= 0;
    const extraHoj = fromId === "qiyana" && iid === "hoj" && s.copyCount(st, "qiyana", "hoj", virt) > 1;
    const ok = function(id: string): boolean {
      const earlier = s.holderOrder(id) < fromOrder;
      const sendExtraHoj = extraHoj && s.lists(id, "hoj", st) && s.copyCount(st, id, "hoj", virt) < 1;
      const higher = earlier || !fromLists || sendExtraHoj;
      const offPrimary = primaryFrom && s.holderOrder(id) > fromOrder && !sendExtraHoj;
      const free = freeSlots(st, id) > 0;
      return id !== fromId && id !== "neeko" && !claimed[id] && higher && !offPrimary && free && s.holderAllowed(st, id, iid, virt);
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  orderLines(st: CoachState): string[] {
    const s = set19RenegadeRerollStrategy;
    const level = s.levelOf(st);
    const stage = s.stageOf(st);
    const both = s.bothTwoCostThree(st);
    const lines: string[] = [];
    const samiraOpen = !s.owns(st, "aurora") || !s.owns(st, "graves");

    if (!stageGe(stage, "2-3") && level <= 3)
      lines.push("ORDER: Do not buy XP before 2-3 (keep 10+ gold at 2-1)");

    if (!s.owns(st, "evelynn") && !s.evelynnUnlocked(st))
      lines.push("ORDER: Unlock Evelynn — field 3 different K/DA or Renegade champions");

    if (!s.owns(st, "evelynn") && s.evelynnUnlocked(st))
      lines.push("ORDER: Unlock Evelynn — unlocked, buy from shop");

    if (level <= 3)
      lines.push("ORDER: Level 4 at 2-3 (20+ gold)");

    if (level === 4)
      lines.push("ORDER: Level 5 at 3-1 (30+ gold)");

    if (level === 5)
      lines.push("ORDER: Level 6 at 3-2");

    if (level === 6 && stageGe(stage, "3-2") && !stageGe(stage, "4-7"))
      lines.push("ORDER: Stage 3 at level 6 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)");

    if (level === 6 && !stageGe(stage, "4-7") && !both)
      lines.push("ORDER: Level 7 once Qiyana and Gragas are 3★ — until then stay at 6 and only roll gold above 50");

    if (level === 6 && !stageGe(stage, "4-7") && both)
      lines.push("ORDER: Level 7 — Qiyana and Gragas are 3★");

    if (level === 6 && stageGe(stage, "4-7"))
      lines.push("ORDER: Level 7 by 4-7 — level deadline beats unfinished 3★ units");

    if (!s.owns(st, "samira") && !s.samiraUnlocked(st) && samiraOpen)
      lines.push("ORDER: Unlock Samira — put 2 items on a Classical, Renegade, or Trickshot champion");

    if (!s.owns(st, "samira") && s.samiraUnlocked(st) && samiraOpen)
      lines.push("ORDER: Unlock Samira — unlocked, buy from shop");

    if (level === 7 && !stageGe(stage, "5-7"))
      lines.push("ORDER: Level 8 at 5-1");

    if (level === 7 && stageGe(stage, "5-7"))
      lines.push("ORDER: Level 8 by 5-7 — level deadline beats an unfinished Evelynn 3★");

    if (!s.owns(st, "pyke") && both)
      lines.push("ORDER: Unlock Pyke — level 7 and 85 gold at the end of combat");

    if (!s.owns(st, "akalitd") && level >= 8)
      lines.push("ORDER: Unlock Akali — 320 True Damage Bling");

    if (level === 8 && stageGe(stage, "6-5"))
      lines.push("ORDER: Level 9 at 6-5");

    return lines;
  }

  buildLines(st: CoachState): string[] {
    const s = set19RenegadeRerollStrategy;
    const lines: string[] = [];
    if (s.owns(st, "qiyana") && !s.wearsAll(st, "qiyana", ["hoj", "eon", "db"]))
      lines.push("BUILD Qiyana: Hand of Justice, Edge of Night, Deathblade.");

    if (s.owns(st, "evelynn") && !s.wearsAll(st, "evelynn", ["jg", "dcap", "hoj"]))
      lines.push("BUILD Evelynn: Jeweled Gauntlet, Rabadon's Deathcap, Hand of Justice.");

    if (s.owns(st, "gragas") && !s.wearsAll(st, "gragas", ["gargoyle", "visage", "crown"]))
      lines.push("BUILD Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard.");

    return lines;
  }

  starLines(_st: CoachState): string[] {
    return [];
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

  /* Level curve. Guide: RR-MOBA-DUET early gates and 4-7 / 5-7 deadlines; RR-ACADEMY level 6; RR-APEX and RR-TFTBUILD level 8 at 5-1.
     Low-HP spend is UNGUIDED: spec does not name an HP cut; other Set 19 strategies spend when HP is critical. */
  levelGoal(st: CoachState): number | null {
    const s = set19RenegadeRerollStrategy;
    const level = s.levelOf(st);
    const stage = s.stageOf(st);
    const spend = s.spendAll(st);
    const both = s.bothTwoCostThree(st);
    return (level < 4 && (stageGe(stage, "2-3") || spend))
      ? 4
      : (level < 5 && (stageGe(stage, "3-1") || spend))
      ? 5
      : (level < 6 && (stageGe(stage, "3-2") || spend))
      ? 6
      : (level < 7 && (both || stageGe(stage, "4-7")))
      ? 7
      : (level < 8 && level >= 7 && (stageGe(stage, "5-1") || spend))
      ? 8
      : (level < 9 && stageGe(stage, "6-5"))
      ? 9
      : null;
  }

  rollNames(st: CoachState): string[] {
    const s = set19RenegadeRerollStrategy;
    const level = s.levelOf(st);
    const ids = (level === 7)
      ? ["evelynn"]
      : s
        .STAR3
        .filter((id) => id !== "evelynn");
    const names: string[] = [];
    ids.forEach((id) => {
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
    const s = set19RenegadeRerollStrategy;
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
    const traits = s.traitCounts(ownedIds(st.stars), s.emblemBonus(st));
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
      const play: PlayEntry[] = [{ unit: "qiyana", reason: s.PLAY_QIYANA }];
      if (s.owns(st, "gragas"))
        play.push({ unit: "gragas", reason: s.PLAY_GRAGAS });

      if (s.owns(st, "evelynn"))
        play.push({ unit: "evelynn", reason: s.PLAY_EVELYNN });

      return {
        action: action,
        reasons: head.concat(notes),
        eclipse: null,
        traits: traits,
        play: play
      };
    }

    const both = s.bothTwoCostThree(st);
    /* Do not level to 7 before both 3★s unless the stage is 4-7 or later. Spec §10 guard. */
    const stay6 = level === 6 && !stageGe(stage, "4-7") && !both;
    const goal = stay6
      ? null
      : s.levelGoal(st);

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
    const named = s.nameList(names);
    const rollLine = (!rollLevel || !stageGe(stage, "3-2") || !names.length || !rollGold)
      ? null
      : (spend
        ? `ROLL for ${named}. Spend all gold`
        : (level === 7)
          ? "ROLL for Evelynn. Only spend gold above 50"
          : (names.length === 2)
            ? "ROLL for Qiyana and Gragas. Only spend gold above 50"
            : `ROLL for ${named}. Only spend gold above 50`);
    if (stay6)
      return pack("STAY", ["STAY at level 6. Hold XP until Qiyana and Gragas are 3-star", rollLine]);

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
    const s = set19RenegadeRerollStrategy;
    const out: GuidanceNeed[] = [];
    s
      .PREFERRED_HOLDERS
      .forEach((uid) => {
      if (s.itemTotal(st, uid) >= s.ITEM_CAP)
        return;

      const live = function(_iid: string): boolean {
        return (uid === "qiyana")
          ? true
          : s.owns(st, uid);
      };
      const covered = function(iid: string): boolean {
        return s.copyCount(st, uid, iid) >= s.copyCapNow(st, uid, iid);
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
    const s = set19RenegadeRerollStrategy;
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
      const live = uid === "qiyana" || s.owns(st, uid);
      if (!listed || !live || s.itemTotal(st, uid) >= s.ITEM_CAP)
        return false;

      if (s.copyCount(st, uid, iid) >= s.copyCapNow(st, uid, iid))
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
    const s = set19RenegadeRerollStrategy;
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
    const s = set19RenegadeRerollStrategy;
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

      if (item.id === "tg" && !(s.owns(st, "graves") && s.onBoard(st, "graves") && freeSlots(st, "graves") >= GEAR_SLOTS))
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
      const holder = s.emblemHolder(st, {}, itemId);
      if (!holder || !canMake(pool, a, b) || (slots[holder] || 0) <= 0)
        return;

      const snapPool = Object.assign({}, pool);
      const snapWorn: Record<string, CompBag> = {};
      activeUnits().forEach((u) => { snapWorn[u.id] = Object.assign({}, wornPool[u.id]); });
      const srcA = takeOne(a, holder);
      const srcB = takeOne(b, holder);

      if (srcA === false || srcB === false) {
        pool = snapPool;
        wornPool = snapWorn;
        return;
      }

      slots[holder] = (slots[holder] || 0) - 1;
      builds.push({
        unit: holder,
        unitName: UNIT[holder].name,
        have: true,
        item: ITEM[itemId],
        note: note,
        off: null
      });
    }

    /* Renegade Emblem: pan + gloves. Guide: RR-ACADEMY circlet/crown grant the emblem; holder order is spec §6. */
    craftEmblem("pan", "gloves", "s19-renegade", "Renegade Emblem");
    const madeRenegade = builds.some((b) => {
      const item = b.item;
      return !!(item && item.id === "s19-renegade");
    });
    if (!madeRenegade)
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
    const s = set19RenegadeRerollStrategy;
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
      const moveKey = `${c.from}:${c.item}`;
      if (moved[moveKey])
        return;

      const dest = s.moveTarget(st, c.from, c.item, claimed, virt);
      if (!dest)
        return;

      moved[moveKey] = true;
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
    const s = set19RenegadeRerollStrategy;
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
    const s = set19RenegadeRerollStrategy;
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
    const s = set19RenegadeRerollStrategy;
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
    const s = set19RenegadeRerollStrategy;
    const hits: Array<{ item: ItemDef; unit: string; rank: number }> = [];
    s
      .ITEM_PRIO
      .forEach((uid) => {
      if (!UNIT[uid] || uid === "neeko")
        return;

      s
        .bisOf(uid, st)
        .forEach((iid) => {
          const row = ITEM[iid];
          const wants = compId
            ? (!!row && (row.a === compId || row.b === compId))
            : iid === itemId;
          const skip = !row || row.emblem;
          if (skip || !wants || s.copyCount(st, uid, iid) >= s.copyCapNow(st, uid, iid))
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
    const s = set19RenegadeRerollStrategy;
    const blocker = s.holdBlocker(st, virt, compId, itemId);
    const target = s.holdTarget(st, compId, itemId);
    const bare = !target || !blocker || blocker.indexOf("for ") === 0 || blocker.indexOf("no use yet") === 0;
    const named = !!blocker && blocker.indexOf("no unit") === 0;
    const waiting = !!blocker && blocker.indexOf("is not on your board yet") >= 0;
    if (bare || named || waiting)
      return blocker;

    const itemName = target
      .item
      .name;
    const unitName = UNIT[target.unit].name;
    return `for ${itemName} on ${unitName} — ${blocker}`;
  }

  holdBlocker(st: CoachState, virt: CoachState, compId: string | null, itemId: string | null): string {
    const s = set19RenegadeRerollStrategy;
    const it = itemId
      ? ITEM[itemId]
      : null;

    if (it && it.emblem) {
      const trait = it.trait || it.name;
      return (!s.emblemHolder(st, {}, it.id))
        ? `for ${it.name} — no board unit without ${trait} has a free slot`
        : `for ${it.name}`;
    }

    if (it && it.id === "tg")
      return s.tgHoldWhy(st);

    if (compId === "pan" || compId === "spatula")
      return "for Renegade Emblem or K/DA Emblem";

    const anyHolder = s
      .ITEM_PRIO
      .some((uid) => s.holderGate(st, uid));
    if (!anyHolder)
      return "no unit that can carry items is on your board yet";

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

    if (!compId && it) {
      const slam = s.leftoverDest(virt, it, null, {});

      if (!slam) {
        const line = s.itemLine(it.id) || ((it.role === "TANK")
          ? "tank"
          : (it.role === "CARRY")
            ? "damage"
            : "");
        const holders = s
          .ITEM_PRIO
          .filter((id) => s.holderGate(st, id) && (!line || s.unitLine(id) === line));
        return (!holders.length)
          ? "no unit that can carry items is on your board yet"
          : `${UNIT[holders[0]].name} has no free slot`;
      }

    }

    return compId
      ? "no use yet — no BiS item for your current holders uses it"
      : "no valid holder yet — keep it for the next BiS item";
  }

  tgWhy(st: CoachState, dest: string): string {
    const filled = GEAR_SLOTS - freeSlots(st, dest);
    return filled === 0
      ? `${GEAR_SLOTS} empty slots`
      : `${UNIT[dest].name} has ${filled} of ${GEAR_SLOTS} slots filled`;
  }

  tgHoldWhy(st: CoachState): string {
    const s = set19RenegadeRerollStrategy;
    if (!s.owns(st, "graves") || !s.onBoard(st, "graves"))
      return "Graves is not on your board yet";

    const filled = GEAR_SLOTS - freeSlots(st, "graves");
    return `no unit has ${GEAR_SLOTS} free slots — Graves has ${filled} of ${GEAR_SLOTS} slots filled`;
  }

  suggestedActions(
    st: CoachState,
    focus: DecideResult,
    spots: PlacementNotes,
    mistakes: CoachNote[],
    built: SuggestBuildsResult
  ): SuggestedAction[] {
    const s = set19RenegadeRerollStrategy;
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
      const boardMove = /^BENCH\b/.test(t) || /^MOVE .+ to (the )?(front|back) row/.test(t) || /^MOVE .+ to row \d/.test(t);
      const boardPlace = /^MOVE .+ next to /.test(t) || /^PLACE .+ on the board$/.test(t);
      return (/Under \d+ HP|spend everything|spend to stabilize/i.test(t))
        ? "hp"
        : (boardMove || boardPlace)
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
      const uniq = (place && place.loot != null)
        ? `${k}#loot${place.loot}`
        : k;
      if (!uniq || seen[uniq])
        return;

      seen[uniq] = true;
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

      if (b.item) {
        const rec = recipeOf(b.item) || { a: b
          .item
          .a, b: b
          .item
          .b };
        if (rec.a)
          cover(`comp:${rec.a}`);

        if (rec.b)
          cover(`comp:${rec.b}`);

        reserveSlot(b.unit, { kind: "item", id: b
          .item
          .id });
      }

    });
    const reservedNow = Object.assign({}, st, { gear: reservedGear });
    (built.places || []).forEach((p) => {
      if (!p.unit || !s.holderGate(st, p.unit) || freeSlots(reservedNow, p.unit) <= 0)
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
    return set19RenegadeRerollStrategy
      .AUGMENTS
      .slice();
  }
}

const set19RenegadeRerollStrategy = new Set19RenegadeRerollStrategy();

registerStrategy("set19", {
  id: "renegade-reroll",
  name: "Renegade Reroll",
  rankOrder: set19RenegadeRerollStrategy.BOARD_PRIO,
  itemPrio: set19RenegadeRerollStrategy.ITEM_PRIO,
  star3: set19RenegadeRerollStrategy.STAR3,
  front: set19RenegadeRerollStrategy.FRONT,
  tankIds: set19RenegadeRerollStrategy.TANK_IDS,
  carryIds: set19RenegadeRerollStrategy.CARRY_IDS,
  targetTraits: set19RenegadeRerollStrategy.TARGET_TRAITS,
  decide: set19RenegadeRerollStrategy.decide,
  suggestBuilds: set19RenegadeRerollStrategy.suggestBuilds,
  placementNotes: set19RenegadeRerollStrategy.placementNotes,
  itemNotes: set19RenegadeRerollStrategy.itemNotes,
  suggestedActions: set19RenegadeRerollStrategy.suggestedActions,
  suggestPositions: set19RenegadeRerollStrategy.suggestPositions,
  eclipsePlan: set19RenegadeRerollStrategy.eclipsePlan,
  hasLunarEmblem: set19RenegadeRerollStrategy.hasLunarEmblem,
  relocateDest: set19RenegadeRerollStrategy.relocateDest,
  itemDest: set19RenegadeRerollStrategy.itemDest,
  saveLine: set19RenegadeRerollStrategy.saveLine,
  buyXpLine: set19RenegadeRerollStrategy.buyXpLine,
  preferredComponentIds: set19RenegadeRerollStrategy.preferredComponentIds,
  guidanceNeeds: set19RenegadeRerollStrategy.guidanceNeeds,
  rankAugments: set19RenegadeRerollStrategy.rankAugments,
  artifacts: [
    { name: "Infinity Force", icon: "../assets/artifact-generic.png", holder: "Qiyana", note: "TFT Academy alt build." },
    { name: "Mittens", icon: "../assets/artifact-generic.png", holder: "Qiyana", note: "TFT Academy alt build." },
    { name: "Gold Collector", icon: "../assets/artifact-generic.png", holder: "Qiyana", note: "TFT Academy alt build. TFT Flow also lists Gold Collector." }
  ]
});
