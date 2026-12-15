/* Set 19 — K/DA Reroll. Spec: req/set19-kda.md. Guides: req/set19-kda-guides.md.
   Guide: K-ACADEMY, K-BLITZ-GUIDE, K-BLITZ-ARTICLE, K-BLITZ-STATS, K-MOBA-COMP, K-TFTGUIDES, K-LACASITA.
   No pivots and no Contested checkbox (§11). Quest units are gated in kda-strategy.ts. */
class Set19KdaStrategy extends StrategyBase implements Strategy {
  id = "kda";
  name = "K/DA Reroll";

  /* Fielding order. Guide: K-ACADEMY, K-BLITZ-GUIDE, K-MOBA-COMP, K-TFTDESK, K-TFTGUIDES, K-LACASITA, K-BLITZ-STATS.
     Kennen is omitted. UNGUIDED: keep the roster to K/DA plus Ekko. */
  BOARD_PRIO: string[] = ["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko", "kaisa"];
  ITEM_PRIO: string[] = ["neeko", "gragas", "seraphine", "evelynn", "akalikda", "leona19", "lillia"];
  PRIMARY_HOLDERS: string[] = ["neeko", "gragas"];
  STAR3: string[] = ["neeko", "lillia", "gragas", "seraphine", "evelynn"];
  FRONT: string[] = ["gragas", "leona19", "lillia", "ekko", "evelynn"];
  TANK_IDS: string[] = ["gragas", "leona19", "lillia"];
  CARRY_IDS: string[] = ["neeko", "seraphine", "evelynn", "akalikda"];
  QUEST_UNIT_IDS: string[] = ["evelynn", "akalikda", "seraphine"];
  TANK_COMP_IDS: string[] = ["vest", "cloak"];
  /* Tie order. UNGUIDED: closest component form of K-ACADEMY's item priority. */
  PREFERRED_COMP_ORDER: string[] = ["tear", "gloves", "rod", "sword", "vest", "cloak", "belt", "bow"];
  PREFERRED_HOLDERS: string[] = ["neeko", "gragas", "seraphine", "evelynn", "akalikda"];
  DAMAGE_ITEMS: string[] = ["shojin", "jg", "flail", "dcap", "arch", "blue", "void", "morello", "red", "gs", "hoj", "nashor", "eon", "ie", "sterak", "db"];
  TANK_ITEMS: string[] = ["gargoyle", "visage", "crown", "warmog", "steadfast", "claw", "even"];
  /* Never craft these while Akali is not owned (§4 rule 5). Guide: K-TFTGUIDES, K-BLITZ-GUIDE, K-ACADEMY. */
  AKALI_LOCKED: string[] = ["hoj", "eon", "red"];
  TG_CANDIDATES: string[] = ["lillia", "seraphine", "evelynn"];
  /* Seraphine and Evelynn as TG candidates. UNGUIDED: K-LACASITA / K-BLITZ-UNIT only name Lillia. */
  CORE_UNITS: string[] = ["neeko", "neeko", "gragas", "neeko", "gragas", "gragas", "seraphine", "seraphine", "seraphine", "evelynn", "evelynn", "evelynn", "akalikda", "akalikda", "akalikda"];
  CORE_ITEMS: string[] = ["shojin", "jg", "gargoyle", "flail", "visage", "crown", "void", "morello", "shojin", "jg", "flail", "dcap", "hoj", "eon", "red"];
  ITEM_CAP = 3;
  NO_ORDER = 99;
  AKALI_STARS = 12;
  STAR_PUSH = 13;
  STAR_GOAL = 15;
  STAR_WEAK = 5;
  ROLL_CAP = 3;
  EVE_NEED = 3;
  PLAY_REASON = "level 5 slow roll above 50 gold for 3★ Neeko, Lillia and Gragas, then push K/DA to 15 star levels";

  /* §7. Lillia [0,4] and Ekko [0,5] are unguided (K-BLITZ-GUIDE and K-ACADEMY disagree). */
  TANK_ORDER: string[] = ["gragas", "leona19", "lillia", "ekko"];
  ANCHOR_HEX: PosCoord = [0, 3];
  FIXED_FRONT: Record<string, PosCoord> = { leona19: [0, 2], lillia: [0, 4], ekko: [0, 5] };
  FLANK_HEX: Record<string, PosCoord> = { evelynn: [0, 6], akalikda: [1, 6] };
  ROW0_FILL: number[] = [2, 4, 5, 1, 0, 6];
  OVERFLOW_FRONT_COLS: number[] = [3, 2, 4, 1, 5, 0, 6];
  CARRY_HEX: PosCoord = [3, 6];
  BACK_ORDER: string[] = ["seraphine", "kaisa"];
  BACK_COLS: number[] = [6, 5, 4, 3, 2, 1, 0];
  BACK_ROW = 3;
  FRONT_ROW = 0;

  BIS: Record<string, { core: string[]; fallback: string[] }> = {
    neeko: { core: ["shojin", "jg", "flail"], fallback: ["dcap", "arch", "blue"] },
    gragas: { core: ["gargoyle", "visage", "crown"], fallback: ["warmog", "steadfast", "even"] },
    seraphine: { core: ["void", "morello", "shojin"], fallback: ["red", "blue"] },
    evelynn: { core: ["jg", "flail", "dcap"], fallback: ["gs", "hoj", "nashor"] },
    akalikda: { core: ["hoj", "eon", "red"], fallback: ["ie", "sterak", "db"] },
    leona19: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "steadfast", "claw"] },
    lillia: { core: ["warmog", "gargoyle", "steadfast"], fallback: ["claw", "even"] }
  };

  /* Guide: K-BLITZ-GUIDE, K-TFTDESK (6 K/DA, 2 Bodyguard, 2 Juggernaut, 2 Prodigy). */
  TARGET_TRAITS: TargetTrait[] = [
    { name: "K/DA", ids: ["neeko", "lillia", "gragas", "evelynn", "leona19", "akalikda", "kaisa"], need: 6 },
    { name: "Bodyguard", ids: ["lillia", "leona19"], need: 2 },
    { name: "Juggernaut", ids: ["gragas", "ekko"], need: 2 },
    { name: "Prodigy", ids: ["neeko", "ekko"], need: 2 }
  ];

  /* Guide: K-BLITZ-ARTICLE, K-TFTDESK, K-BLITZ-STATS, K-BLITZ-GUIDE, K-ACADEMY, K-MOBA-COMP, K-LACASITA. */
  AUGMENTS: string[] = [
    "star-power", "running-wild", "k-da-circlet", "k-da-crown", "k-da-prismatic-tour", "k-da-prismatic-tour-plus",
    "deadlier-caps", "prismatic-ticket", "pandoras-bench", "chalice-of-power", "staffsmith-ii", "staffsmith",
    "no-scout-no-pivot", "trade-sector", "patience-is-a-virtue", "cloning", "bundle-o-shrooms-ii", "bundle-o-shrooms",
    "crafted-crafting", "makeshift-armor-ii", "weight-the-worth", "u-r-f", "heroic-grab-bag"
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
        : set19KdaStrategy.saveLine(gold, cost);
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

  /* No pivot. UNGUIDED: no fetched guide names a switch off K/DA. Always null so decide never pivots. */
  eclipsePlan(_owned: string[], _spat: number, _tear: number, _stage: string, _emblemWorn: boolean): EclipsePlan {
    return null;
  }

  traitCounts(owned: string[]): TraitCountRow[] {
    return set19KdaStrategy
      .TARGET_TRAITS
      .map((r) => {
        const n = r
          .ids
          .filter((id) => owned.indexOf(id) >= 0)
          .length;
        return { name: r.name, n: n, need: r.need, on: n >= r.need };
      });
  }

  /* Distinct K/DA ids on the hex board. Bench does not count. An emblem holder is not added.
     UNGUIDED: star helper ignores the emblem holder (Seraphine is not in set19Catalog.kda). */
  kdaStarLevels(st: CoachState): number {
    const seen: Record<string, boolean> = {};
    let n = 0;
    (st.placed || []).forEach((p) => {
      if (!p || seen[p.id] || set19Catalog
        .kda
        .indexOf(p.id) < 0)
        return;

      seen[p.id] = true;
      n += st.stars[p.id] || 0;
    });
    return n;
  }

  renegadeIds(): string[] {
    const traits = set19Catalog.traits || [];
    for (let i = 0; i < traits.length; i++) {
      if (traits[i].name === "Renegade")
        return traits[i]
          .ids
          .slice();
    }
    return [];
  }

  /* Guide: K-NINJA, K-MOBA-GUIDE, K-TFTDESK. Bench does not count. */
  kdaRenegadeOnBoard(st: CoachState): number {
    const s = set19KdaStrategy;
    const ren = s.renegadeIds();
    const seen: Record<string, boolean> = {};
    let n = 0;
    (st.placed || []).forEach((p) => {
      if (!p || seen[p.id])
        return;

      const kda = set19Catalog
        .kda
        .indexOf(p.id) >= 0;
      const renegade = ren.indexOf(p.id) >= 0;
      if (!kda && !renegade)
        return;

      seen[p.id] = true;
      n += 1;
    });
    return n;
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19KdaStrategy.BOARD_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id] as PlacedUnit);
  }

  isFront(id: string): boolean {
    const u = UNIT[id];
    const range = u && u.range;
    return typeof range === "number" && range <= 1;
  }

  leadFirst(ids: string[], order: string[]): string[] {
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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

    if (ids.indexOf("evelynn") >= 0)
      put("evelynn", s
        .FLANK_HEX
        .evelynn);

    if (ids.indexOf("akalikda") >= 0)
      put("akalikda", s
        .FLANK_HEX
        .akalikda);

    const front = ids.filter((id) => s.isFront(id) && !placedIds[id]);
    const tanks = s.leadFirst(front.filter((id) => s
      .TANK_ORDER
      .indexOf(id) >= 0), s.TANK_ORDER);
    const otherMelee = front
      .filter((id) => s
        .TANK_ORDER
        .indexOf(id) < 0)
      .sort();
    const anchor = tanks[0] || otherMelee[0];
    if (anchor)
      put(anchor, s.ANCHOR_HEX);

    if (anchor === "gragas") {
      s
        .TANK_ORDER
        .forEach((id) => {
          if (id !== "gragas" && ids.indexOf(id) >= 0)
            put(id, s.FIXED_FRONT[id]);
        });
    }

    const restFront = s.leadFirst(front.filter((id) => !placedIds[id]), s.TANK_ORDER);
    restFront.forEach((id) => {
      put(id, free(s.FRONT_ROW, s.ROW0_FILL) || free(1, s.OVERFLOW_FRONT_COLS) || free(2, s.OVERFLOW_FRONT_COLS));
    });

    const back = ids.filter((id) => !s.isFront(id));
    if (back.indexOf("neeko") >= 0)
      put("neeko", s.CARRY_HEX);
    else {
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
    const s = set19KdaStrategy;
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
      if (!UNIT[p.id] || bad[p.id] || s.isFront(p.id) || p.pos[0] !== s.FRONT_ROW)
        return;

      notes.push(`MOVE ${UNIT[p.id].name} to the back row`);
      bad[p.id] = true;
    });
    placed.forEach((p) => {
      if (!UNIT[p.id] || bad[p.id] || !s.isFront(p.id) || p.pos[0] !== s.BACK_ROW)
        return;

      notes.push(`MOVE ${UNIT[p.id].name} to the front row`);
      bad[p.id] = true;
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

  /* ---------- items (§4) ---------- */

  bisOf(uid: string, st?: CoachState): string[] {
    return set19KdaStrategy
      .coreOf(uid, st)
      .concat(set19KdaStrategy.fallbackOf(uid, st));
  }

  /* Guide: K-TFTGUIDES. Emblem worn: core is void, shojin and morello leads the fallbacks. */
  coreOf(uid: string, st?: CoachState): string[] {
    const s = set19KdaStrategy;
    if (uid === "seraphine" && st && s.wearsItem(st, uid, "s19-kda"))
      return ["void", "shojin"];

    const row = s.BIS[uid];
    return row
      ? row
        .core
        .slice()
      : [];
  }

  fallbackOf(uid: string, st?: CoachState): string[] {
    const s = set19KdaStrategy;
    if (uid === "seraphine" && st && s.wearsItem(st, uid, "s19-kda"))
      return ["morello", "red", "blue"];

    const row = s.BIS[uid];
    return row
      ? row
        .fallback
        .slice()
      : [];
  }

  lists(uid: string, iid: string, st?: CoachState): boolean {
    return set19KdaStrategy
      .bisOf(uid, st)
      .indexOf(iid) >= 0;
  }

  unitLine(uid: string): string {
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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
    return ids.every((iid) => set19KdaStrategy.wearsItem(st, uid, iid));
  }

  /* Rule 1: owned and on the hex board. Ekko and Kai'Sa have no BiS row. */
  holderGate(st: CoachState, uid: string): boolean {
    const s = set19KdaStrategy;
    return s.BIS[uid] !== undefined && s.owns(st, uid) && s.onBoard(st, uid) && !holdsTg(st, uid);
  }

  blockedByPrimary(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19KdaStrategy;
    const prim = (s.itemLine(iid) === "damage")
      ? "neeko"
      : "gragas";
    if (uid === prim || !s.owns(st, prim))
      return false;

    const canUse = s.lists(prim, iid, st) && !s.wearsItem(st, prim, iid, virt);
    return canUse && s.itemTotal(st, prim, virt) < s.ITEM_CAP;
  }

  /* Rules 1–5 and 9–10. Slots are checked by the caller. */
  holderAllowed(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19KdaStrategy;
    if (!s.holderGate(st, uid) || s.wearsItem(st, uid, iid, virt) || !s.lists(uid, iid, st))
      return false;

    if (s.unitLine(uid) !== s.itemLine(iid))
      return false;

    if (s
      .AKALI_LOCKED
      .indexOf(iid) >= 0 && !s.owns(st, "akalikda"))
      return false;

    const lilliaTank = uid === "lillia" && s.itemLine(iid) === "tank";
    const gragasBlocks = s.owns(st, "gragas") && s.onBoard(st, "gragas") && !s.wearsItem(st, "gragas", iid, virt);
    return (lilliaTank && gragasBlocks)
      ? false
      : (s
      .PRIMARY_HOLDERS
      .indexOf(uid) >= 0)
      ? true
      : (uid === "lillia" && !s.owns(st, "gragas"))
      ? true
      : !s.blockedByPrimary(st, uid, iid, virt);
  }

  seraphineCanHold(st: CoachState, claimed: ClaimMap): boolean {
    const s = set19KdaStrategy;
    return s.owns(st, "seraphine") && s.onBoard(st, "seraphine") && !claimed.seraphine
      && freeSlots(st, "seraphine") > 0 && !s.wearsItem(st, "seraphine", "s19-kda");
  }

  tgDest(st: CoachState, claimed: ClaimMap): string | null {
    const s = set19KdaStrategy;
    const ready = s
      .TG_CANDIDATES
      .filter((id) => {
      return id && !claimed[id] && s.owns(st, id) && s.onBoard(st, id) && freeSlots(st, id) >= GEAR_SLOTS && !holdsTg(st, id);
    });
    return ready[0] || null;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    const s = set19KdaStrategy;
    claimed = claimed || {};
    if (!it)
      return null;

    if (it.emblem)
      return (it.id === "s19-kda" && s.seraphineCanHold(st, claimed))
        ? "seraphine"
        : null;

    if (it.id === "tg")
      return s.tgDest(st, claimed);

    const ok = function(id: string): boolean {
      return id !== fromId && !claimed[id] && freeSlots(st, id) > 0 && s.holderAllowed(st, id, it.id);
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    return set19KdaStrategy.itemDest(it, fromId, st, eclipse, claimed);
  }

  /* Rule 7. Items do not move off Neeko or Gragas onto a later holder. Guide: K-ACADEMY late transfer is not implemented. */
  moveTarget(st: CoachState, fromId: string, iid: string, claimed: ClaimMap, virt?: Record<string, string[]>): string | null {
    const s = set19KdaStrategy;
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
      const offPrimary = (fromId === "neeko" || fromId === "gragas") && s.holderOrder(id) > fromOrder;
      const free = freeSlots(st, id) > 0;
      return id !== fromId && !claimed[id] && higher && !offPrimary && free && s.holderAllowed(st, id, iid, virt);
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  /* ---------- economy and ORDER (§8, §9, §10) ---------- */

  orderLines(st: CoachState): string[] {
    const s = set19KdaStrategy;
    const level = s.levelOf(st);
    const stage = s.stageOf(st);
    const neeko = s.starsOf(st, "neeko");
    const lillia = s.starsOf(st, "lillia");
    const gragas = s.starsOf(st, "gragas");
    const both = neeko >= s.ITEM_CAP && lillia >= s.ITEM_CAP;
    const eve = s.kdaRenegadeOnBoard(st);
    const stars = s.kdaStarLevels(st);
    const lines: string[] = [];

    if (!stageGe(stage, "2-3") && level <= s.ITEM_CAP)
      lines.push("ORDER: Do not buy XP before 2-3 (keep 10+ gold at 2-1)");

    if (!s.owns(st, "seraphine") && !stageGe(stage, "2-4"))
      lines.push("ORDER: Unlock Seraphine — 4 rerolls before the 2-4 carousel");

    if (level <= s.ITEM_CAP)
      lines.push("ORDER: Level 4 at 2-3 (20+ gold)");

    if (!s.owns(st, "evelynn") && eve < s.EVE_NEED)
      lines.push("ORDER: Unlock Evelynn — field 3 different K/DA or Renegade champions");

    if (!s.owns(st, "evelynn") && eve >= s.EVE_NEED)
      lines.push("ORDER: Unlock Evelynn — unlocked, buy from shop");

    if (level <= 4)
      lines.push("ORDER: Level 5 at 3-2");

    if (level === 5 && stageGe(stage, "3-1") && !stageGe(stage, "4-1"))
      lines.push("ORDER: Stage 3 at level 5 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)");

    if (level <= 5 && !stageGe(stage, "4-1") && !both)
      lines.push("ORDER: Level 6 once Neeko and Lillia are 3★ — until then stay at 5 and only roll gold above 50");

    if (level <= 5 && !stageGe(stage, "4-1") && both)
      lines.push("ORDER: Level 6 — Neeko and Lillia are 3★");

    if (level <= 5 && stageGe(stage, "4-1"))
      lines.push("ORDER: Level 6 by 4-1 — level deadline beats unfinished 3★ units");

    if (level === 6 && !stageGe(stage, "4-5") && gragas < s.ITEM_CAP)
      lines.push("ORDER: Level 7 once Gragas is 3★ — until then stay at 6 and only roll gold above 50");

    if (level === 6 && !stageGe(stage, "4-5") && gragas >= s.ITEM_CAP)
      lines.push("ORDER: Level 7 — Gragas is 3★");

    if (level === 6 && stageGe(stage, "4-5"))
      lines.push("ORDER: Level 7 by 4-5 — level deadline beats unfinished 3★ units");

    if (!s.owns(st, "akalikda") && level >= 5 && stars < s.AKALI_STARS)
      lines.push(`ORDER: Unlock Akali — reach 12 K/DA star levels (now ${stars}); do not cash in 320 True Damage Bling`);

    if (!s.owns(st, "akalikda") && stars >= s.AKALI_STARS)
      lines.push("ORDER: Unlock Akali — 12 K/DA star levels reached, buy her from the shop");

    if (level === 7)
      lines.push("ORDER: Level 8 at 5-2");

    if (level === 8)
      lines.push("ORDER: Level 9 at 6-2 — add Kai'Sa for 15 K/DA");

    return lines;
  }

  buildLines(st: CoachState): string[] {
    const s = set19KdaStrategy;
    const lines: string[] = [];
    if (s.owns(st, "neeko") && !s.wearsAll(st, "neeko", s.coreOf("neeko", st)))
      lines.push("BUILD Neeko: Spear of Shojin, Jeweled Gauntlet, Striker's Flail.");

    if (s.owns(st, "gragas") && !s.wearsAll(st, "gragas", s.coreOf("gragas", st)))
      lines.push("BUILD Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard.");

    const seraEmblem = s.wearsItem(st, "seraphine", "s19-kda");
    if (s.owns(st, "seraphine") && !seraEmblem && !s.wearsAll(st, "seraphine", ["void", "morello", "shojin"]))
      lines.push("BUILD Seraphine: Void Staff, Morellonomicon, Spear of Shojin.");

    if (s.owns(st, "seraphine") && seraEmblem && !s.wearsAll(st, "seraphine", ["void", "shojin"]))
      lines.push("BUILD Seraphine: K/DA Emblem, Void Staff, Spear of Shojin.");

    if (s.owns(st, "akalikda") && !s.wearsAll(st, "akalikda", s.coreOf("akalikda", st)))
      lines.push("BUILD Akali: Hand of Justice, Edge of Night, Red Buff.");

    return lines;
  }

  starLines(st: CoachState): string[] {
    const s = set19KdaStrategy;
    const lines: string[] = [];
    const n = s.kdaStarLevels(st);
    const level = s.levelOf(st);
    if (level >= 6 && n >= s.STAR_WEAK && n < s.STAR_PUSH)
      lines.push(`STRATEGY: K/DA is at ${n} star levels — push to 13, then 15 (5 to 10 is the weakest place to stop)`);

    /* Bail-out trigger stage 4-5. UNGUIDED: matches the level 7 deadline. Guide: K-BLITZ-ARTICLE. */
    const missing = s.starsOf(st, "neeko") < s.ITEM_CAP && s.starsOf(st, "lillia") < s.ITEM_CAP && s.starsOf(st, "gragas") < s.ITEM_CAP;
    if (stageGe(s.stageOf(st), "4-5") && missing)
      lines.push("STRATEGY: K/DA 3★ units are not coming — keep K/DA at 3 and play your strongest board");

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
    const s = set19KdaStrategy;
    const level = s.levelOf(st);
    const stage = s.stageOf(st);
    const spend = s.spendAll(st);
    const both = s.starsOf(st, "neeko") >= s.ITEM_CAP && s.starsOf(st, "lillia") >= s.ITEM_CAP;
    const gragas3 = s.starsOf(st, "gragas") >= s.ITEM_CAP;
    return (level < 4 && (stageGe(stage, "2-3") || spend))
      ? 4
      : (level < 5 && (stageGe(stage, "3-2") || spend))
      ? 5
      : (level < 6 && (both || stageGe(stage, "4-1") || spend))
      ? 6
      : (level < 7 && (gragas3 || stageGe(stage, "4-5") || spend))
      ? 7
      : (level < 8 && stageGe(stage, "5-2"))
      ? 8
      : (level < 9 && stageGe(stage, "6-2"))
      ? 9
      : null;
  }

  /* 50-gold floor at level 7. UNGUIDED: K-ACADEMY's Eve roll gives no floor. Guide: K-BLITZ-STATS, K-BLITZ-GUIDE. */
  rollNames(st: CoachState): string[] {
    const s = set19KdaStrategy;
    const level = s.levelOf(st);
    const names: string[] = [];
    s
      .STAR3
      .forEach((id) => {
      if (names.length >= s.ROLL_CAP || !s.owns(st, id) || s.starsOf(st, id) >= s.ITEM_CAP)
        return;

      const from = id === "evelynn"
        ? 7
        : 5;
      if (level >= from)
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
    const s = set19KdaStrategy;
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
        play: [{ unit: "neeko", reason: s.PLAY_REASON }]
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

    const both = s.starsOf(st, "neeko") >= s.ITEM_CAP && s.starsOf(st, "lillia") >= s.ITEM_CAP;
    const names = s.rollNames(st);
    const rollLevel = level === 5 || level === 6 || level === 7;
    const rollGold = spend
      ? gold > 0
      : gold > GOLD_INTEREST;
    const rollLine = (!rollLevel || !stageGe(stage, "3-1") || !names.length || !rollGold)
      ? null
      : (spend
        ? `ROLL for 3★ ${s.nameList(names)}. Spend all gold`
        : `ROLL above 50 gold for 3★ ${s.nameList(names)}. Stop at 50`);
    const stay5 = level === 5 && stageGe(stage, "3-2") && !stageGe(stage, "4-1") && !both;
    if (stay5)
      return pack("STAY", ["STAY at level 5. Hold XP until Neeko and Lillia are 3-star", rollLine]);

    const stay6 = level === 6 && !stageGe(stage, "4-5") && s.starsOf(st, "gragas") < s.ITEM_CAP;
    if (stay6)
      return pack("STAY", ["STAY at level 6. Hold XP until Gragas is 3-star", rollLine]);

    const saveWindow = (level === 3 || level === 4) && !stageGe(stage, "3-2");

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

  /* ---------- components (§5, §5b) ---------- */

  guidanceNeeds(st: CoachState): GuidanceNeed[] {
    const s = set19KdaStrategy;
    const out: GuidanceNeed[] = [];
    s
      .PREFERRED_HOLDERS
      .forEach((uid) => {
      if (s.itemTotal(st, uid) >= s.ITEM_CAP)
        return;

      const live = function(iid: string): boolean {
        return (uid === "neeko")
          ? true
          : (uid === "gragas")
          ? iid === "gargoyle" || s.owns(st, "gragas")
          : s.owns(st, uid);
      };
      const covered = function(iid: string): boolean {
        return (s.wearsItem(st, uid, iid))
          ? true
          : uid === "gragas" && s.wearsItem(st, "lillia", iid);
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
    const s = set19KdaStrategy;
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
      const gargoyle = uid === "gragas" && iid === "gargoyle";
      const live = s.owns(st, uid) || uid === "neeko" || gargoyle;
      if (!listed || !live || s.itemTotal(st, uid) >= s.ITEM_CAP || s.wearsItem(st, uid, iid))
        return false;

      if (uid === "gragas" && s.wearsItem(st, "lillia", iid))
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

  /* ---------- builds ---------- */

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
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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
        .AKALI_LOCKED
        .indexOf(item.id) >= 0 && !s.owns(st, "akalikda"))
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

    /* K/DA Emblem before other crafts so Spatula + Rod is not spent on a damage item. Guide: K-MOBA-COMP, K-ACADEMY, K-TFTGUIDES. */
    const emblemReady = s.owns(st, "seraphine") && s.onBoard(st, "seraphine") && !s.wearsItem(st, "seraphine", "s19-kda");

    if (canMake(pool, "spatula", "rod") && emblemReady && (slots.seraphine || 0) > 0) {
      const snapPool = Object.assign({}, pool);
      const snapWorn: Record<string, CompBag> = {};
      activeUnits().forEach((u) => { snapWorn[u.id] = Object.assign({}, wornPool[u.id]); });
      const srcA = takeOne("spatula", "seraphine");
      const srcB = takeOne("rod", "seraphine");

      if (srcA === false || srcB === false) {
        pool = snapPool;
        wornPool = snapWorn;
      } else {
        slots.seraphine = (slots.seraphine || 0) - 1;
        const sera = UNIT.seraphine;
        builds.push({
          unit: "seraphine",
          unitName: sera.name,
          have: true,
          item: ITEM["s19-kda"],
          note: "K/DA Emblem",
          off: null
        });
      }

    }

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
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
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
    const s = set19KdaStrategy;
    const hits: Array<{ item: ItemDef; unit: string; rank: number }> = [];
    s
      .ITEM_PRIO
      .forEach((uid) => {
      if (!UNIT[uid])
        return;

      /* Do not name Edge of Night, Hand of Justice or Red Buff while Akali is not owned. */
      s
        .bisOf(uid, st)
        .forEach((iid) => {
          const row = ITEM[iid];
          const locked = s
            .AKALI_LOCKED
            .indexOf(iid) >= 0 && !s.owns(st, "akalikda");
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
    const s = set19KdaStrategy;
    const blocker = s.holdBlocker(st, virt, compId, itemId);
    const target = s.holdTarget(st, compId, itemId);
    const bare = !target || !blocker || blocker.indexOf("for ") === 0 || blocker.indexOf("no use yet") === 0;
    const named = !!blocker && (blocker.indexOf("no unit") === 0 || blocker.indexOf("no Lillia") === 0);
    const waiting = !!blocker && (blocker.indexOf("Akali is not") === 0 || blocker.indexOf("waiting for Gragas") === 0);
    if (bare || named || waiting)
      return blocker;

    const itemName = target
      .item
      .name;
    const unitName = UNIT[target.unit].name;
    return `for ${itemName} on ${unitName} — ${blocker}`;
  }

  holdBlocker(st: CoachState, virt: CoachState, compId: string | null, itemId: string | null): string {
    const s = set19KdaStrategy;
    const it = itemId
      ? ITEM[itemId]
      : null;

    if (it && it.emblem) {
      return (it.id !== "s19-kda")
        ? `no use yet — this comp only uses the K/DA Emblem, keep the ${it.name} for another comp`
        : (!s.owns(st, "seraphine") || !s.onBoard(st, "seraphine"))
        ? "for K/DA Emblem on Seraphine — Seraphine is not on your board yet"
        : "for K/DA Emblem on Seraphine — Seraphine has no free slot";
    }

    if (it && it.id === "tg")
      return s.tgHoldWhy(st);

    if (compId === "spatula")
      return (!s.owns(st, "seraphine") || !s.onBoard(st, "seraphine"))
        ? "for K/DA Emblem on Seraphine — Seraphine is not on your board yet"
        : "for K/DA Emblem on Seraphine — Seraphine has no free slot";

    const anyHolder = s
      .ITEM_PRIO
      .some((uid) => s.holderGate(st, uid));
    if (!anyHolder)
      return "no unit that can carry items is on your board yet";

    const tankPiece = !!compId && s
      .TANK_COMP_IDS
      .indexOf(compId) >= 0;
    const lilliaFull = s.owns(st, "lillia") && s.itemTotal(st, "lillia") >= s.ITEM_CAP;
    if (tankPiece && !s.owns(st, "gragas") && lilliaFull)
      return "waiting for Gragas";

    const target = s.holdTarget(st, compId, itemId);

    if (target && s.holderGate(st, target.unit)) {
      const block = s.holderBlock(st, virt, target.unit, [target
        .item
        .id], compId);
      return block || "no valid holder yet — keep it for the next BiS item";
    }

    if (target) {
      const who = UNIT[target.unit].name;
      return (s.owns(st, target.unit))
        ? `${who} is not on your board yet`
        : (s
          .QUEST_UNIT_IDS
          .indexOf(target.unit) >= 0)
        ? `${who} is not on your board yet`
        : `waiting for ${who}`;
    }

    const lockedPiece = !!compId && (compId === "sword" || compId === "vest" || compId === "bow" || compId === "tear" || compId === "gloves");
    return (lockedPiece && !s.owns(st, "akalikda"))
      ? "Akali is not on your board yet"
      : compId
      ? "no use yet — no BiS item for your current holders uses it"
      : "no valid holder yet — keep it for the next BiS item";
  }

  tgWhy(st: CoachState, dest: string): string {
    const s = set19KdaStrategy;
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
      : "Lillia";
    return `${UNIT[dest].name} is the next carrier with ${GEAR_SLOTS} empty slots — ${firstName} has ${filled} of ${GEAR_SLOTS} slots filled`;
  }

  tgHoldWhy(st: CoachState): string {
    const s = set19KdaStrategy;
    const onBoard = s
      .TG_CANDIDATES
      .filter((id) => s.owns(st, id) && s.onBoard(st, id));
    if (!onBoard.length)
      return "no Lillia, Seraphine or Evelynn on your board";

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
    const s = set19KdaStrategy;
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
    return set19KdaStrategy
      .AUGMENTS
      .slice();
  }
}

const set19KdaStrategy = new Set19KdaStrategy();

registerStrategy("set19", {
  id: "kda",
  name: "K/DA Reroll",
  hideableOrderPatterns: ["^\\s*ORDER:\\s*Unlock Seraphine\\b"],
  rankOrder: set19KdaStrategy.BOARD_PRIO,
  itemPrio: set19KdaStrategy.ITEM_PRIO,
  star3: set19KdaStrategy.STAR3,
  front: set19KdaStrategy.FRONT,
  tankIds: set19KdaStrategy.TANK_IDS,
  carryIds: set19KdaStrategy.CARRY_IDS,
  targetTraits: set19KdaStrategy.TARGET_TRAITS,
  decide: set19KdaStrategy.decide,
  suggestBuilds: set19KdaStrategy.suggestBuilds,
  placementNotes: set19KdaStrategy.placementNotes,
  itemNotes: set19KdaStrategy.itemNotes,
  suggestedActions: set19KdaStrategy.suggestedActions,
  suggestPositions: set19KdaStrategy.suggestPositions,
  eclipsePlan: set19KdaStrategy.eclipsePlan,
  hasLunarEmblem: set19KdaStrategy.hasLunarEmblem,
  relocateDest: set19KdaStrategy.relocateDest,
  itemDest: set19KdaStrategy.itemDest,
  saveLine: set19KdaStrategy.saveLine,
  buyXpLine: set19KdaStrategy.buyXpLine,
  preferredComponentIds: set19KdaStrategy.preferredComponentIds,
  guidanceNeeds: set19KdaStrategy.guidanceNeeds,
  rankAugments: set19KdaStrategy.rankAugments
});
