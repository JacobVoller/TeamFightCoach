/* Set 19 — Jazz Jhin strategy (MetaTFT cluster 430000, Fast 8). Spec: req/set19-jhin.md.
   Pivot tips are STRATEGY-only (never auto-switch). No scouting checkbox — pivots use dead-comp / opener signals. */
class Set19JhinStrategy extends StrategyBase implements Strategy {
  id = "jhin";
  name = "Jazz Jhin";

  STAR3: string[] = [];
  BOARD_PRIO: string[] = ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"];
  EARLY_BODIES: string[] = ["renata", "katarina", "samira"];
  /* Units strip / picker / ranks modal: the order a Fast 8 Jazz Jhin game most likely obtains the units
     (display only; fielding order stays BOARD_PRIO). Shop odds by level (1c..5c): L4 55/30/15, L6 30/40/25/5,
     L7 19/30/40/10/1, L8 17/24/32/24/3. Quest units rank by when they unlock.
     1. katarina (1c): in every stage 2 shop.
     2. samira (2c quest): unlocks as soon as two items sit on a Classical unit (first slam, stage 2).
     3. nasus, renata, lucian (2c shop): level 4 at 2-1 shows 2-costs; Classical bodies first, Jazz Lucian is needed last.
     4. ksante (3c shop): level 6 at 3-2, 25% of the shop.
     5. thresh (4c quest): Classical for 275s Captivated, mid stage 3 at best, realistically 3-7 to 4-2.
     6. galio (3c quest): level 7 at 3-7, once the Bodyguard/Frontman/Juggernaut count is met.
     7. jhin, mel (4c shop): first shown at level 7 (10%), found by the level 8 roll-down at 4-2 (24%); Jhin first.
     8. vladimir (5c quest): level 8 and one fight with 1 unit in the front two rows (4-2 or later).
     9. smeech (7c quest): level 9 with 9 non-unique traits and a Hitmaker. */
  STRIP_ORDER: string[] = ["katarina", "samira", "nasus", "renata", "lucian", "ksante", "thresh", "galio", "jhin", "mel", "vladimir", "smeech"];
  FLEX_HIGH: string[] = ["missfortune", "rell"];
  FLEX_TEN: string[] = ["rell", "missfortune"];
  ITEM_PRIO: string[] = ["jhin", "thresh", "vladimir", "mel", "nasus", "ksante", "galio"];
  PRIMARY_HOLDERS: string[] = ["jhin", "thresh"];
  TEMP_HOLDERS: string[] = ["samira", "katarina"];
  FRONT: string[] = ["thresh", "nasus", "ksante", "galio"];
  TANK_IDS: string[] = ["thresh", "nasus", "ksante", "galio"];
  CARRY_IDS: string[] = ["jhin", "vladimir", "mel"];
  EARLY_CARRY: string[] = ["samira", "katarina"];
  QUEST_UNIT_IDS: string[] = ["thresh", "vladimir", "smeech", "samira", "galio"];
  CLASSICAL: string[] = ["jhin", "thresh", "vladimir", "nasus", "katarina", "renata", "samira"];
  TANK_COMP_IDS: string[] = ["vest", "cloak", "belt"];
  PREFERRED_COMP_ORDER: string[] = ["sword", "gloves", "bow", "vest", "cloak", "belt", "tear", "rod"];
  PREFERRED_HOLDERS: string[] = ["jhin", "thresh", "vladimir", "mel"];
  TACT_ITEMS: string[] = ["tcrown", "tcape", "tshield"];
  DAMAGE_ITEMS: string[] = ["ie", "lw", "db", "gs", "flail", "rb", "blue", "morello", "shojin", "void", "jg", "dcap", "arch"];
  TANK_ITEMS: string[] = ["gargoyle", "visage", "crown", "warmog", "steadfast", "claw"];
  DAMAGE_UNITS: string[] = ["jhin", "vladimir", "mel", "samira", "katarina"];
  ROLL_FLOOR = 10;
  ITEM_CAP = 3;
  NO_ORDER = 99;
  BIS: Record<string, { core: string[]; fallback: string[] }> = {
    jhin: { core: ["ie", "lw", "db"], fallback: ["flail", "gs", "rb"] },
    thresh: { core: ["gargoyle", "visage", "crown"], fallback: ["warmog", "steadfast", "claw"] },
    vladimir: { core: ["blue", "morello"], fallback: ["jg", "dcap", "arch", "void"] },
    mel: { core: ["morello", "shojin", "void"], fallback: ["blue"] },
    nasus: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "steadfast", "claw"] },
    ksante: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "steadfast", "claw"] },
    galio: { core: ["gargoyle", "warmog", "visage"], fallback: ["crown", "steadfast", "claw"] },
    samira: { core: ["ie", "lw"], fallback: ["rb", "gs", "db"] },
    katarina: { core: ["ie", "lw"], fallback: ["gs", "db", "rb"] }
  };
  BUILD_LINES: Record<string, string> = {
    jhin: "BUILD Jhin: Infinity Edge, Last Whisper, Deathblade.",
    thresh: "BUILD Thresh: Gargoyle Stoneplate, Spirit Visage, Crownguard.",
    vladimir: "BUILD Vladimir: Blue Buff, Morellonomicon."
  };

  TARGET_TRAITS: TargetTrait[] = [
    { name: "Classical", ids: this.CLASSICAL, need: 4 },
    { name: "Jazz", ids: ["lucian", "galio", "smeech"], need: 3 },
    { name: "Encore", ids: ["jhin", "lucian"], need: 2 },
    { name: "Bodyguard", ids: ["nasus", "ksante"], need: 2 },
    { name: "Frontman", ids: ["galio", "thresh"], need: 2 },
    { name: "Arcanist", ids: ["mel", "vladimir"], need: 2 }
  ];

  /* Positions are computed from the fielded units, level and Vladimir ownership (spec §7); there is no end-game layout table.
     Role comes from UnitDef.range: range <= 1 plays the front, anything else (or no range) plays the back. */
  TANK_PRIO: string[] = ["thresh", "nasus", "ksante", "galio", "rell"];
  MELEE_PRIO: string[] = ["katarina", "smeech"];
  RANGED_PRIO: string[] = ["jhin", "mel", "vladimir", "lucian", "samira", "renata", "missfortune"];
  FRONT_COLS: number[] = [3, 4, 2, 5, 1, 6, 0];
  BACK_COLS: number[] = [6, 5, 4, 3, 2, 1, 0];
  QUEST_LEVEL = 8;
  GROUP_STEP = 100;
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
      : set19JhinStrategy.saveLine(gold, cost);
  }

  /** ORDER "Leveling:" milestones (level-3 plan); a bullet is shown only while the player is below its level. */
  readonly LEVELING_MILESTONES: ReadonlyArray<{ level: number; label: string }> = [
    { level: 4, label: "Level 4 at 2-1 — natural XP" },
    { level: 5, label: "Level 5 at 2-5 — buy XP (~4 gold)" },
    { level: 6, label: "Level 6 at 3-2 — buy XP (~12 gold)" },
    { level: 7, label: "Level 7 at 3-7 — buy XP (~24 gold)" }
  ];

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

  classicalCount(owned: string[]): number {
    return set19JhinStrategy
      .CLASSICAL
      .filter((id) => owned.indexOf(id) >= 0)
      .length;
  }

  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    const n = set19JhinStrategy.classicalCount(owned);
    return (n >= 1)
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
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
    const shyvanaItems = worn(st, "shyvana")
      .filter((e) => e.kind === "item")
      .length;
    return (st
      .stars
      .annie || 0) >= 2 || (st
      .stars
      .shyvana || 0) > 0 || shyvanaItems >= 1;
  }

  pivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    return (ecl !== false)
      ? null
      : (!stageGe(set19JhinStrategy.stageOf(st), "4-1"))
      ? null
      : (set19JhinStrategy.ionicOpener(st))
      ? "PIVOT to Ionic Spark: Jazz Jhin opener is dead (switch STRATEGY to Ionic Spark)"
      : (set19JhinStrategy.hyperpopOpener(st))
      ? "PIVOT to Hyperpop Reroll: Jazz Jhin opener is dead (switch STRATEGY to Hyperpop Reroll)"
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

  /* ---------- board ---------- */

  boardPrefer(st: CoachState): string[] {
    const s = set19JhinStrategy;
    const level = s.levelOf(st);
    const early = s.EARLY_BODIES;
    const core = s.BOARD_PRIO;
    const thresh = s.owns(st, "thresh");
    return (level <= 5)
      ? ["jhin", "thresh", "nasus"].concat(early, ["mel", "ksante"], core, s.FLEX_HIGH)
      : (level === 6 && thresh)
      ? ["jhin", "thresh", "nasus", "mel", "ksante", "lucian", "galio"].concat(core, early, s.FLEX_HIGH)
      : (level === 6)
      ? ["jhin", "thresh", "nasus"].concat(early, ["mel", "ksante", "lucian", "galio"], core, s.FLEX_HIGH)
      : (level === 7)
      ? core.concat(early, s.FLEX_HIGH)
      : (level === 8)
      ? core.concat(early, s.FLEX_HIGH)
      : (level === 9)
      ? core.concat(s.FLEX_HIGH, early)
      : core.concat(s.FLEX_TEN, early);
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

  /** Front group = range <= 1. A unit with no range value is treated as back group. */
  isFront(id: string): boolean {
    const range = UNIT[id]
      ? UNIT[id].range
      : undefined;
    return typeof range === "number" && range <= 1;
  }

  /** Sort key inside a group: priority list index first, then the fallback offset, then unit id. */
  groupRank(id: string, lists: string[][]): number {
    for (let i = 0; i < lists.length; i++) {
      const at = lists[i].indexOf(id);
      if (at >= 0)
        return i * set19JhinStrategy.GROUP_STEP + at;
    }
    return lists.length * set19JhinStrategy.GROUP_STEP;
  }

  orderGroup(ids: string[], lists: string[][]): string[] {
    const s = set19JhinStrategy;
    return ids
      .slice()
      .sort((a, b) => (s.groupRank(a, lists) - s.groupRank(b, lists)) || (a < b
        ? -1
        : a > b
        ? 1
        : 0));
  }

  /** Vladimir unlock: only 1 champion in the front two rows. Active at level 8+ while he is not owned. */
  questRuleActive(st: CoachState | null | undefined): boolean {
    return !!st && set19JhinStrategy.levelOf(st) >= set19JhinStrategy.QUEST_LEVEL && !((st
      .stars
      .vladimir || 0) > 0);
  }

  damageItemCount(st: CoachState, id: string): number {
    return worn(st, id)
      .filter((e) => e && e.kind === "item" && set19JhinStrategy
      .DAMAGE_ITEMS
      .indexOf(e.id) >= 0)
      .length;
  }

  /** Back-row carry: Jhin, else the back unit holding the most damage items (ties: RANGED_PRIO), else the first. */
  pickCarry(back: string[], st: CoachState | null | undefined): string | undefined {
    const s = set19JhinStrategy;
    if (back.indexOf("jhin") >= 0)
      return "jhin";

    let best: string | undefined;
    let most = -1;
    back.forEach((id) => {
      const n = st
        ? s.damageItemCount(st, id)
        : 0;

      if (n > most) {
        most = n;
        best = id;
      }

    });
    return best;
  }

  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const s = set19JhinStrategy;
    const pool = st
      ? ownedPlacedPool(st, placed)
      : (placed || []).slice();
    const prefer = st
      ? s.boardPrefer(st)
      : s.BOARD_PRIO;
    const selected = st
      ? s.selectForBoard(pool, boardCap(st), prefer)
      : pool;
    const byId: Record<string, PlacedUnit> = {};
    selected.forEach((p) => { byId[p.id] = p; });
    const ids = selected.map((p) => p.id);
    const front = s.orderGroup(ids.filter((id) => s.isFront(id)), [s.TANK_PRIO, s.MELEE_PRIO]);
    const back = s.orderGroup(ids.filter((id) => !s.isFront(id)), [s.RANGED_PRIO]);
    const used: Record<string, boolean> = {};
    const out: PlacedUnit[] = [];
    function free(row: number, cols: number[]): PosCoord | undefined {
      const col = cols.filter((c) => !used[`${row},${c}`])[0];
      return (col === undefined)
        ? undefined
        : [row, col];
    }
    function put(id: string, pos: PosCoord | undefined): boolean {
      if (!pos)
        return false;

      used[`${pos[0]},${pos[1]}`] = true;
      out.push(Object.assign({}, byId[id], { pos: [pos[0], pos[1]] }));
      return true;
    }

    // Front group: Vladimir quest rule keeps exactly one unit in rows 0–1; otherwise a contiguous row 0 (overflow row 1).
    front.forEach((id, i) => {
      const pos = s.questRuleActive(st)
        ? (i === 0
          ? free(0, [3])
          : free(2, s.FRONT_COLS) || free(1, s.FRONT_COLS))
        : (free(0, s.FRONT_COLS) || free(1, s.FRONT_COLS));
      put(id, pos);
    });

    // Back group: the carry takes the bottom-right corner, the rest follow along row 3 (overflow row 2).
    const carry = s.pickCarry(back, st);
    const backOrder = (carry === undefined)
      ? back
      : [carry].concat(back.filter((id) => id !== carry));
    backOrder.forEach((id) => {
      put(id, free(3, s.BACK_COLS) || free(2, s.FRONT_COLS));
    });
    return out;
  }
  placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes {
    const s = set19JhinStrategy;
    const byId: Record<string, PlacedUnit | undefined> = {};
    placed.forEach((p) => { byId[p.id] = p; });
    const notes: string[] = [], bad: Record<string, boolean> = {};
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

    // Role rule: ranged units never stand in row 0 and melee units never stand in row 3.
    placed.forEach((p) => {
      if (!UNIT[p.id] || bad[p.id] || s.isFront(p.id) || p.pos[0] !== 0)
        return;

      notes.push(`MOVE ${UNIT[p.id].name} to the back row`);
      bad[p.id] = true;
    });
    placed.forEach((p) => {
      if (!UNIT[p.id] || bad[p.id] || !s.isFront(p.id) || p.pos[0] !== 3)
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

  /**
   * Board lines for units obtained for the first time THIS round (`st.acquired[id] === st.stage`, spec §3 / §10).
   * `PLACE <Unit> on the board` when the suggested board wants the unit and it is not on the hex board yet, plus a
   * `BENCH <Other>` (with the reason) for every fielded unit the suggested board drops to make room.
   * Both disappear once the unit is on the board / the other unit is off it, or when the stage string changes.
   * Pure function of `st`; empty when `acquired` is absent, so older saves and untracked games are unaffected.
   */
  newUnitBoardLines(st: CoachState): { place: Array<{ text: string; why: string }>; bench: Array<{ text: string; why: string }> } {
    const s = set19JhinStrategy;
    const out = { place: [] as Array<{ text: string; why: string }>, bench: [] as Array<{ text: string; why: string }> };
    const acq = st.acquired;
    if (!acq)
      return out;

    const board = st.placed || [];
    const fresh = activeUnits()
      .map((u) => u.id)
      .filter((id) => acq[id] === st.stage && s.owns(st, id));
    if (!fresh.length)
      return out;

    const ideal: Record<string, PlacedUnit | undefined> = {};
    s
      .suggestPositions(board, st)
      .forEach((p) => { ideal[p.id] = p; });
    const adds = fresh.filter((id) => !!ideal[id] && !board.some((p) => p.id === id));
    if (!adds.length)
      return out;

    adds.forEach((id) => {
      const pos = (ideal[id] as PlacedUnit).pos;
      out
        .place
        .push({ text: `PLACE ${UNIT[id].name} on the board`, why: `row ${pos[0] + 1}, column ${pos[1] + 1}` });
    });
    const who = adds
      .map((id) => UNIT[id].name)
      .join(" and ");
    board
      .filter((p) => !ideal[p.id] && !!UNIT[p.id])
      .forEach((p) => {
        out
          .bench
          .push({ text: `BENCH ${UNIT[p.id].name}`, why: `${who} ${adds.length === 1
          ? "takes"
          : "take"} the slot` });
      });
    return out;
  }

  /* ---------- item rules (spec §4) ---------- */

  itemRank(uid: string, iid: string): number {
    return itemEquipRank(uid, iid);
  }
  bisOf(uid: string): string[] {
    const row = set19JhinStrategy.BIS[uid];
    return row
      ? row
        .core
        .concat(row.fallback)
      : [];
  }
  coreOf(uid: string): string[] {
    const row = set19JhinStrategy.BIS[uid];
    return row
      ? row
        .core
        .slice()
      : [];
  }
  fallbackOf(uid: string): string[] {
    const row = set19JhinStrategy.BIS[uid];
    return row
      ? row
        .fallback
        .slice()
      : [];
  }
  lists(uid: string, iid: string): boolean {
    return set19JhinStrategy
      .bisOf(uid)
      .indexOf(iid) >= 0;
  }
  unitLine(uid: string): string {
    const s = set19JhinStrategy;
    return (s
      .DAMAGE_UNITS
      .indexOf(uid) >= 0)
      ? "damage"
      : (s
        .TANK_IDS
        .indexOf(uid) >= 0)
      ? "tank"
      : "";
  }
  itemLine(iid: string): string {
    const s = set19JhinStrategy;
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
    const s = set19JhinStrategy;
    const main = s
      .ITEM_PRIO
      .indexOf(uid);
    const temp = s
      .TEMP_HOLDERS
      .indexOf(uid);
    return (main >= 0)
      ? main
      : (temp >= 0)
      ? s
        .ITEM_PRIO
        .length + temp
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
    return ids.every((iid) => set19JhinStrategy.wearsItem(st, uid, iid));
  }

  /** Rule 1: owned, on the suggested board, not a TG holder, not a never-hold unit. */
  holderGate(st: CoachState, uid: string): boolean {
    const s = set19JhinStrategy;
    const known = s.BIS[uid] !== undefined;
    return known && s.owns(st, uid) && s.onSuggestedBoard(st, uid) && !holdsTg(st, uid);
  }

  /** Rule 9: before Jhin is owned the first of samira / katarina holds his damage items. */
  tempAllowed(st: CoachState, uid: string): boolean {
    const s = set19JhinStrategy;
    if (s.owns(st, "jhin"))
      return false;

    const samiraReady = s.owns(st, "samira") && s.onSuggestedBoard(st, "samira") && freeSlots(st, "samira") > 0;
    return (uid === "samira")
      ? true
      : !samiraReady;
  }

  /** Rule 3: a leftover holder waits while its primary holder is below 3 items and can use the item. */
  blockedByPrimary(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19JhinStrategy;
    const prim = (s.itemLine(iid) === "damage")
      ? "jhin"
      : "thresh";
    if (uid === prim || !s.owns(st, prim))
      return false;

    const canUse = s.lists(prim, iid) && !s.wearsItem(st, prim, iid, virt);
    return canUse && s.itemTotal(st, prim, virt) < s.ITEM_CAP;
  }

  /** Rules 1–4, 6, 9, 10 (slots are checked by the caller). */
  holderAllowed(st: CoachState, uid: string, iid: string, virt?: Record<string, string[]>): boolean {
    const s = set19JhinStrategy;
    if (!s.holderGate(st, uid))
      return false;

    const lineOk = s.unitLine(uid) === s.itemLine(iid) && s.lists(uid, iid);
    return (!lineOk || s.wearsItem(st, uid, iid, virt))
      ? false
      : (s
        .TEMP_HOLDERS
        .indexOf(uid) >= 0)
      ? s.tempAllowed(st, uid)
      : (s
        .PRIMARY_HOLDERS
        .indexOf(uid) >= 0)
      ? true
      : !s.blockedByPrimary(st, uid, iid, virt);
  }

  /** Slayer Emblem: Jhin once he wears ie + lw, else Vladimir once he wears blue + morello. */
  slayerHolder(st: CoachState, claimed: ClaimMap): string | null {
    const s = set19JhinStrategy;
    function open(uid: string, need: string[]): boolean {
      return s.holderGate(st, uid) && !claimed[uid] && s.wearsAll(st, uid, need) && freeSlots(st, uid) > 0;
    }
    return (open("jhin", ["ie", "lw"]))
      ? "jhin"
      : (open("vladimir", ["blue", "morello"]))
      ? "vladimir"
      : null;
  }

  tactHolder(st: CoachState, fromId: string | null, claimed: ClaimMap): string | null {
    const s = set19JhinStrategy;
    const ok = function(id: string): boolean {
      return id !== fromId && !claimed[id] && s.holderGate(st, id) && freeSlots(st, id) > 0;
    };
    return s.ITEM_PRIO.filter(ok)[0] || null;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    const s = set19JhinStrategy;
    claimed = claimed || {};
    if (!it)
      return null;

    if (it.emblem)
      return (it.id === "s19-slayer")
        ? s.slayerHolder(st, claimed)
        : null;

    if (s
      .TACT_ITEMS
      .indexOf(it.id) >= 0)
      return s.tactHolder(st, fromId, claimed);

    const order = s
      .ITEM_PRIO
      .concat(s.TEMP_HOLDERS);
    const ok = function(id: string): boolean {
      return id !== fromId && !claimed[id] && freeSlots(st, id) > 0 && s.holderAllowed(st, id, it.id);
    };
    return order.filter(ok)[0] || null;
  }
  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    return set19JhinStrategy.itemDest(it, fromId, st, eclipse, claimed);
  }

  /** Rule 7: where a worn item may move (null when no legal target). */
  moveTarget(st: CoachState, fromId: string, iid: string, claimed: ClaimMap, virt?: Record<string, string[]>): string | null {
    const s = set19JhinStrategy;
    const fromLists = s.lists(fromId, iid);
    const fromOrder = s.holderOrder(fromId);
    const order = s
      .ITEM_PRIO
      .concat(s.TEMP_HOLDERS);
    const ok = function(id: string): boolean {
      const higher = s.holderOrder(id) < fromOrder || !fromLists;
      const free = freeSlots(st, id) > 0;
      return id !== fromId && !claimed[id] && higher && free && s.holderAllowed(st, id, iid, virt);
    };
    return order.filter(ok)[0] || null;
  }

  /* ---------- decide ---------- */

  orderLines(st: CoachState, level: number, stage: string): string[] {
    const s = set19JhinStrategy;
    const lines: string[] = [];
    const jhin = s.starsOf(st, "jhin");
    const thresh = s.starsOf(st, "thresh");
    const both2 = jhin >= 2 && thresh >= 2;

    // Only milestones above the current level are listed; labels (incl. "~N gold" figures, which are
    // relative to the previous milestone of the full level-3 plan) stay stable as earlier ones drop off.
    const levelingBullets = s
      .LEVELING_MILESTONES
      .filter((m) => m.level > level)
      .map((m) => `\n- ${  m.label}`);
    if (levelingBullets.length > 0)
      lines.push(`ORDER: Leveling:${  levelingBullets.join("")}`);

    if (level <= 6 && (jhin <= 0 || thresh <= 0))
      lines.push(
        "ORDER: Slam:\n- Infinity Edge + Last Whisper on Samira or Katarina\n- Gargoyle Stoneplate on Nasus"
      );

    if (thresh <= 0 && stageGe(stage, "2-5"))
      lines.push("ORDER: Unlock Thresh: keep Classical active until enemies have spent 275 seconds Captivated; itemize him as soon as he arrives.");

    if (!s.owns(st, "galio") && level >= 6)
      lines.push("ORDER: Unlock Galio: at level 7, have enough Bodyguard, Frontman or Juggernaut traits active.");

    if (level >= 7 && level < 9 && !(level === 8 && both2))
      lines.push("ORDER: Level to 8 at 4-2, then roll for 2★ Jhin and Thresh.");

    if (!s.owns(st, "vladimir") && level >= 8)
      lines.push("ORDER: Unlock Vladimir: at level 8, fight once with only 1 champion in your front two rows.");

    if (level === 8)
      lines.push("ORDER: Level to 9 once Jhin and Thresh are 2★.");

    if (!s.owns(st, "smeech") && level >= 9)
      lines.push("ORDER: Unlock Smeech: at level 9, have 9 or more non-unique traits active; field Miss Fortune with Lucian for one combat, then swap in Smeech.");

    return lines;
  }

  strategyLines(st: CoachState, level: number, stage: string, ecl: EclipsePlan): string[] {
    const s = set19JhinStrategy;
    const lines: string[] = [];
    ["jhin", "thresh", "vladimir"].forEach((uid) => {
      const need = s.coreOf(uid);
      if (s.owns(st, uid) && !s.wearsAll(st, uid, need))
        lines.push(s.BUILD_LINES[uid]);
    });
    const classicalN = s.classicalCount(ownedIds(st.stars));

    if (classicalN < 2 && !stageGe(stage, "3-1")) {
      lines.push("STRATEGY: Play 2 Classical ASAP (Katarina / Nasus) — need Classical active by 2-5 for a realistic Thresh unlock by 4-2");
    } else if (classicalN < 2 && !stageGe(stage, "4-1")) {
      lines.push("STRATEGY: Classical still off — buy Katarina / Nasus / Renata / Samira so Thresh can open");
    }

    const jhin = s.starsOf(st, "jhin");
    const thresh = s.starsOf(st, "thresh");
    const needTwo = jhin < 2 || (thresh > 0 && thresh < 2);

    if (level === 8 && needTwo)
      lines.push("Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8.");

    if (stageGe(stage, "3-2") && !s.wearsAll(st, "jhin", s.coreOf("jhin")))
      lines.push("STRATEGY: Rageblade is not ideal on Jhin but playable early for tempo — prefer IE / LW / DB");

    if (ecl === false)
      lines.push("STRATEGY: Jazz Jhin opener is dead — switch to Ionic Spark or Hyperpop Reroll if you hold that opener");

    return lines;
  }

  decide(st: CoachState): DecideResult {
    const s = set19JhinStrategy;
    const level = s.levelOf(st);
    const gold = Math.max(0, num(st.gold, 0));
    const hp = Math.max(0, Math.min(HP_FULL, num(st.hp, HP_FULL)));
    const stage = s.stageOf(st);
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const owned = ownedIds(st.stars);
    const ecl = s.eclipsePlan(owned, st
      .comps
      .spatula, st
      .comps
      .tear, stage, false);
    const traits = s.traitCounts(owned);
    const hpCut = allIn
      ? HP_ALLIN_CUT
      : late
        ? HP_LATE_CUT
        : HP_CRITICAL;
    const bleed = hp < hpCut;
    const noInterest = !!st.interestDisabled;
    const spendAll = allIn || bleed;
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
        : s.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    }
    function rollLine(unitName: string): string {
      return (spendAll)
        ? `ROLL for ${unitName}. Spend all gold`
        : `ROLL for ${unitName}. Stop below ${s.ROLL_FLOOR} gold.`;
    }
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean) as string[];
      if (lobby)
        body = body.filter((line) => line.indexOf("SAVE ") !== 0);

      const hpLine = hpPressure();
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      const tip = s.pivotReason(st, ecl);

      if (tip) {
        if (body.length)
          body.splice(1, 0, tip);
        else
          body.push(tip);
      }

      const head = lobby
        ? [lobby].concat(body)
        : body;
      const notes = s
        .strategyLines(st, level, stage, ecl)
        .concat(s.orderLines(st, level, stage));
      return {
        action: action,
        reasons: head.concat(notes),
        eclipse: ecl,
        traits: traits,
        play: [{ unit: "jhin", reason: "Fast 8: roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★" }]
      };
    }
    const reasons: Array<string | null> = [];

    if (ecl === false) {

      if (level < 7) {
        reasons.unshift(s.buyXpLine(st, Math.min(7, level + 1), { spendAll: spendAll }) || "BUY XP");
        return pack("LEVEL", reasons);
      }

      return pack("PIVOT", reasons);
    }

    // Levels 4–7 at 2-1 / 2-5 / 3-2 / 3-7
    const gates: Record<number, string> = { 4: "2-1", 5: "2-5", 6: "3-2", 7: "3-7" };

    if (level < 7) {
      const target = level + 1;
      const reached = stageGe(stage, gates[target]) || spendAll;

      if (!reached) {
        reasons.unshift(interestSave(gold));
        return pack("HOLD", reasons);
      }

      const cost = goldToBuyXp(xpToReach(level, st.xp, target, !!st.cheapLevels));
      const tight = target === 7 && !spendAll && !noInterest;

      if (tight && gold - cost < GOLD_SAVE_LOW && gold < cost + GOLD_SAVE_LOW) {
        reasons.unshift("Stabilize — stay above 20 gold until ready to level");
        reasons.unshift(interestSave(gold) || s.saveLine(gold, GOLD_SAVE_LOW));
        return pack("HOLD", reasons);
      }

      if (gold >= cost || spendAll) {
        reasons.unshift(s.buyXpLine(st, target, { spendAll: spendAll }) || `BUY XP to level ${target}`);
        return pack("LEVEL", reasons);
      }

      reasons.unshift(s.buyXpLine(st, target) || `BUY XP to level ${target}`);
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    // Level 8 at 4-2 — stabilize, stay 20g+

    if (level < 8) {
      if (!stageGe(stage, "4-2") && !spendAll)
        return pack("HOLD", reasons);

      const cost8 = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));
      const tight8 = !spendAll && !noInterest && gold < cost8 && gold < GOLD_SAVE_LOW;

      if (tight8) {
        reasons.unshift(s.saveLine(gold, GOLD_SAVE_LOW));
        return pack("HOLD", reasons);
      }

      if (gold >= cost8 || spendAll) {
        reasons.unshift(s.buyXpLine(st, 8, { spendAll: spendAll }) || "BUY XP to level 8");
        return pack("LEVEL", reasons);
      }

      reasons.unshift(s.buyXpLine(st, 8) || "BUY XP to level 8");
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    const rollOpen = spendAll
      ? gold > 0
      : gold > s.ROLL_FLOOR;

    // Level 8: roll for 2★ Jhin and Thresh, level 9 once both are 2★ (Thresh only once owned)

    if (level === 8) {
      const jhin = s.starsOf(st, "jhin");
      const thresh = s.starsOf(st, "thresh");
      const needTwo = jhin < 2 || (thresh > 0 && thresh < 2);

      if (needTwo) {

        if (rollOpen) {
          reasons.unshift(rollLine("2★ Jhin and Thresh"));
          return pack("ROLL", reasons);
        }

        return pack("HOLD", reasons);
      }

      const cost9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

      if (gold >= cost9 || spendAll) {
        reasons.unshift(s.buyXpLine(st, 9, { spendAll: spendAll }) || "BUY XP to level 9");
        return pack("LEVEL", reasons);
      }

      reasons.unshift(s.buyXpLine(st, 9) || "BUY XP to level 9");
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    // Level 9+: roll for 2★ Jhin, Thresh and Vladimir
    const needNine = ["jhin", "thresh", "vladimir"].filter((id) => s.owns(st, id) && s.starsOf(st, id) < 2);

    if (needNine.length && rollOpen) {
      reasons.unshift(rollLine("2★ Jhin, Thresh and Vladimir"));
      return pack("ROLL", reasons);
    }

    if (allIn && gold > 0) {
      reasons.unshift("ROLL. Spend all gold");
      return pack("ROLL", reasons);
    }

    reasons.unshift("Play the board");
    return pack("HOLD", reasons);
  }

  /* ---------- components ---------- */

  /**
   * Items a temporary holder already wears are earmarked for the real holder (spec rule 9): they cover that need
   * while he is not owned, or while a Reforger can move the item onto him. Fresh bag per call (callers decrement it).
   */
  earmarkBag(st: CoachState, uid: string): Record<string, number> {
    const s = set19JhinStrategy;
    const movable = num(st.reforger, 0) >= 1;
    const bag: Record<string, number> = {};
    const sources = (uid === "jhin")
      ? s.TEMP_HOLDERS
      : (uid === "thresh")
      ? ["nasus"]
      : [];

    if (!s.owns(st, uid) || movable) {
      sources.forEach((src) => {
        worn(st, src).forEach((e) => {
          if (e.kind === "item" && s.lists(uid, e.id))
            bag[e.id] = (bag[e.id] || 0) + 1;
        });
      });
    }

    return bag;
  }

  /**
   * GUIDANCE needs (spec §4/§5): Jhin always counts, Thresh's Gargoyle always counts, every other holder once owned.
   * Items worn or earmarked by a temp holder are covered; fallbacks only once the holder's core list is covered.
   */
  guidanceNeeds(st: CoachState): GuidanceNeed[] {
    const s = set19JhinStrategy;
    const out: GuidanceNeed[] = [];
    s
      .PREFERRED_HOLDERS
      .forEach((uid) => {
        const owned = s.owns(st, uid);

        if ((!owned && uid !== "jhin" && uid !== "thresh") || s.itemTotal(st, uid) >= s.ITEM_CAP)
          return;

        const bag = s.earmarkBag(st, uid);
        const open = function(ids: string[]): string[] {
          return ids.filter((iid) => {
            const live = owned || uid === "jhin" || (uid === "thresh" && iid === "gargoyle");

            if (!live || s.wearsItem(st, uid, iid))
              return false;

            if ((bag[iid] || 0) > 0) {
              bag[iid] -= 1;
              return false;
            }

            return true;
          });
        };
        const core = open(s.coreOf(uid));
        core.forEach((iid) => { out.push({ unitId: uid, itemId: iid, tier: 0 }); });

        if (!core.length) {
          open(s.fallbackOf(uid))
            .forEach((iid) => { out.push({ unitId: uid, itemId: iid, tier: 1 }); });
        }

      });
    return out;
  }

  /** Spec §5: score holders jhin, thresh, vladimir, mel by their core items; fallbacks only once the cores are covered. */
  preferredComponentIds(st: CoachState, limit?: number): string[] {
    const s = set19JhinStrategy;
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
    // Loot strip: loose components are in hand; finished items there will be placed, so each covers one need.
    const lootItems: Record<string, number> = {};
    sanitizeLoot(st.loot).forEach((eq) => {
      if (!eq)
        return;

      if (eq.kind === "comp")
        hand[eq.id] = (hand[eq.id] || 0) + 1;
      else if (eq.kind === "item")
        lootItems[eq.id] = (lootItems[eq.id] || 0) + 1;
    });
    // Items a temporary holder wears are earmarked for the real holder (see earmarkBag).
    const tempCover: Record<string, Record<string, number>> = {};
    function earmarked(uid: string): Record<string, number> {
      if (!tempCover[uid])
        tempCover[uid] = s.earmarkBag(st, uid);

      return tempCover[uid];
    }
    const want: string[] = [];
    const order = s.PREFERRED_COMP_ORDER;
    const byOrder = function(a: string, b: string): number {
      return order.indexOf(a) - order.indexOf(b);
    };
    function counts(uid: string, iid: string): boolean {
      const gargoyle = uid === "thresh" && iid === "gargoyle";
      const live = s.owns(st, uid) || uid === "jhin" || gargoyle;
      const open = s.itemTotal(st, uid) < s.ITEM_CAP;
      if (!live || !open || s.wearsItem(st, uid, iid))
        return false;

      const bag = earmarked(uid);

      if ((bag[iid] || 0) > 0) {
        bag[iid] -= 1;
        return false;
      }

      if ((lootItems[iid] || 0) > 0) {
        lootItems[iid] -= 1;
        return false;
      }

      return true;
    }
    function score(ids: string[], uid: string): void {
      ids.forEach((iid) => {
        const it = ITEM[iid];
        const rec = it && (recipeOf(it) || { a: it.a, b: it.b });
        if (!rec || !counts(uid, iid))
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
          if (want.indexOf(c) < 0)
            want.push(c);
        });
      });
    }
    s
      .PREFERRED_HOLDERS
      .forEach((uid) => { score(s.coreOf(uid), uid); });

    if (!want.length)
      s
        .PREFERRED_HOLDERS
        .forEach((uid) => { score(s.fallbackOf(uid), uid); });

    return want.slice(0, n);
  }

  /* ---------- builds ---------- */

  /** Completed item (recipe result) two components auto-combine into on one unit, or null when the pair makes nothing. */
  combinesInto(a: string, b: string): string | null {
    return set19AutoCombine.combinesInto(a, b);
  }

  /** True when putting compId on a unit that already holds `resident` components would auto-combine into an item. */
  wouldAutoCombine(compId: string, resident: string[]): boolean {
    return set19AutoCombine.wouldAutoCombine(compId, resident);
  }

  /** Components resident on a unit: worn in the board state plus any pending PLACEs from the same pass. */
  residentComps(st: HasGear, uid: string, pending?: Record<string, string[]> | null): string[] {
    return set19AutoCombine.residentComps(st, uid, pending);
  }

  bestHolder(compId: string, st: CoachState, slots: SlotMap | null | undefined, virt: Record<string, string[]>, pending?: Record<string, string[]> | null): string | null {
    const s = set19JhinStrategy;
    const holders = s
      .ITEM_PRIO
      .concat(s.TEMP_HOLDERS);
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

    if ((st.comps[compId] || 0) <= 0) {
      const parked = holders.filter((uid) => s.holderGate(st, uid) && holdsComp(uid) && wants(uid, s.bisOf(uid)))[0];
      if (parked)
        return parked;
    }

    const core = holders.filter((uid) => open(uid) && wants(uid, s.coreOf(uid)))[0];
    return core || holders.filter((uid) => open(uid) && wants(uid, s.fallbackOf(uid)))[0] || null;
  }

  suggestBuilds(st: CoachState, _eclipse: EclipsePlan): SuggestBuildsResult {
    const s = set19JhinStrategy;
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
    let slots: SlotMap = {};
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
        wornPool[prefer][compId] -= 1; pool[compId] -= 1; return prefer;
      }

      const roster = activeUnits();
      for (let i = 0; i < roster.length; i++) {
        const id = roster[i].id;

        if ((wornPool[id][compId] || 0) > 0) {
          wornPool[id][compId] -= 1; pool[compId] -= 1; return id;
        }

      }

      if ((pool[compId] || 0) <= 0 || looseCount(compId) <= 0)
        return false;

      pool[compId] -= 1;
      return null;
    }
    function give(uid: string, item: ItemDef, note: string, special?: boolean): boolean {
      if (!item || !UNIT[uid])
        return false;

      if (item.emblem || !item.a || !item.b)
        return false;

      const allowed = special
        ? s.holderGate(st, uid)
        : s.holderAllowed(st, uid, item.id, planned);
      if (!allowed || !canMake(pool, item.a, item.b))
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
      const need = (replaced > 0)
        ? 0
        : 1;

      if ((slots[uid] || 0) < need) {
        pool = snapPool; wornPool = snapWorn; slots = snapSlots; return false;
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
    const boardFull = (st.placed || []).length >= boardCap(st);
    const wantSlot = boardFull || (st.placed || []).length >= s.levelOf(st);
    const tactNote = wantSlot
      ? "+1 board slot (board at cap)"
      : "+1 board slot";
    [["tcrown", "spatula", "spatula"], ["tcape", "spatula", "pan"], ["tshield", "pan", "pan"]].forEach((row) => {
      if (!canMake(pool, row[1], row[2]))
        return;

      const holder = s.ITEM_PRIO.filter((id) => s.holderGate(st, id) && (slots[id] || 0) > 0)[0];
      if (holder)
        give(holder, ITEM[row[0]], tactNote, true);
    });
    const holders = s
      .ITEM_PRIO
      .concat(s.TEMP_HOLDERS);
    // Rule 5: core items first; fallbacks only once no owned holder can still take a core item.
    holders.forEach((uid) => {
      s
        .coreOf(uid)
        .forEach((iid) => {
        give(uid, ITEM[iid], `${UNIT[uid].name} #${s
          .bisOf(uid)
          .indexOf(iid) + 1}`);
      });
    });
    const coreOpen = holders.some((uid) => {
      const room = (slots[uid] || 0) > 0;
      return room && s
        .coreOf(uid)
        .some((iid) => s.holderAllowed(st, uid, iid, planned));
    });

    if (!coreOpen) {
      holders.forEach((uid) => {
        s
          .fallbackOf(uid)
          .forEach((iid) => {
          give(uid, ITEM[iid], `${UNIT[uid].name} #${s
            .bisOf(uid)
            .indexOf(iid) + 1}`);
        });
      });
    }

    const places: PlaceRow[] = [];
    const pendingComps: Record<string, string[]> = {};
    function addPlace(compId: string, unitId: string | null | undefined, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId])
        return;

      if (!s.holderGate(st, unitId) || (slots[unitId] || 0) <= 0)
        return;

      const onUnit = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      const dup = places.some((p) => p.comp === compId);
      if (onUnit || dup)
        return;

      // Never put a component beside a resident/pending one that would auto-combine into an unintended item.
      if (s.wouldAutoCombine(compId, s.residentComps(st, unitId, pendingComps)))
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      pendingComps[unitId] = (pendingComps[unitId] || []).concat([compId]);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    COMP8.forEach((c) => {
      if (!(pool[c] > 0))
        return;

      addPlace(c, s.bestHolder(c, st, slots, planned, pendingComps));
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp")
        return;

      addPlace(eq.id, s.bestHolder(eq.id, st, slots, planned, pendingComps), i);
    });
    return { builds: builds, places: places, pickLine: null };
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

    const ids = set19JhinStrategy.bisOf(unitId);
    for (let i = 0; i < ids.length; i++) {
      const it = ITEM[ids[i]];
      if (!it || it.emblem)
        continue;

      if (it.a !== compId && it.b !== compId)
        continue;

      if (set19JhinStrategy.wearsItem(st, unitId, it.id))
        continue;

      const label = it.short || it.name;
      return (i === 0)
        ? `for BiS ${label}`
        : `for ${label}`;
    }
    return "park until pair";
  }
  /** Reason for relocating a component that is already worn by another unit: "better fit; <item it builds toward>". */
  betterFitWhy(compId: string, unitId: string, st: CoachState): string {
    const why = set19JhinStrategy.placeCompWhy(compId, unitId, "", st);
    const m = /^for (?:BiS )?(.+)$/.exec(why);
    return m
      ? `better fit; ${m[1]}`
      : "better fit";
  }
  combineWhy(note: string | null | undefined, item: ItemDef | null | undefined, unitId: string | null | undefined): string {
    const n = String(note || "").trim();

    if (n) {
      const m = /^(.+) #(\d+)$/.exec(n);
      if (m)
        return m[2] === "1"
          ? `BiS for ${m[1]}`
          : `${m[1]} #${m[2]}`;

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
      : (it.emblem)
      ? "Slayer on the carry"
      : (it.role === "SPECIAL")
      ? "+1 board slot"
      : "free slot";
  }
  moveItemWhy(it: ItemDef, _fromId: string, destId: string | null): string {
    if (!it)
      return "";

    if (!destId)
      return "wrong holder";

    const ranked = set19JhinStrategy.rankedWhy(destId, it.id);
    return (ranked)
      ? ranked
      : "better holder";
  }

  /* ---------- item mistakes (MOVE needs Reforger >= 1) ---------- */

  /**
   * Every MOVE rule 7 allows if Reforgers were unlimited, in priority order: destination holder order
   * (Jhin, Thresh, ...), then the item's rank in that holder's BiS list (ie, lw, db ...), then the source order.
   * The source unit only has to be owned (an item worn by a benched Samira is still wasted); the destination
   * must pass `holderGate`. A destination takes as many moves as it has free slots.
   */
  itemMovePlan(st: CoachState): Array<{ from: string; to: string; item: string }> {
    const s = set19JhinStrategy;
    const found: Array<{ from: string; item: string; key: number[] }> = [];
    activeUnits().forEach((u) => {
      if (!s.owns(st, u.id))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id])
          return;

        const it = ITEM[e.id];
        if (it.emblem || it.role === "SPECIAL")
          return;

        const first = s.moveTarget(st, u.id, it.id, {});
        if (!first)
          return;

        found.push({ from: u.id, item: it.id, key: [s.holderOrder(first), s
          .bisOf(first)
          .indexOf(it.id), s.holderOrder(u.id)] });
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

  /** "A", "A and B", "A, B and C" (item display names). */
  itemNameList(ids: string[]): string {
    const names = ids.map((iid) => ITEM[iid].name);
    return (names.length <= 1)
      ? names.join("")
      : `${names
        .slice(0, -1)
        .join(", ")} and ${names[names.length - 1]}`;
  }

  /**
   * MOVEs the player cannot afford yet: one non-clickable STRATEGY line per source → destination.
   * Wording avoids "MOVE … off … onto" so no ACTIONS line promises a move the Reforger count forbids (spec Case 4).
   */
  reforgerAdvice(plan: Array<{ from: string; to: string; item: string }>, have: number): CoachNote[] {
    const s = set19JhinStrategy;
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
    const s = set19JhinStrategy;
    const have = Math.max(0, Math.floor(num(st.reforger, 0)));
    const plan = s.itemMovePlan(st);
    const notes: CoachNote[] = plan
      .slice(0, have)
      .map((p) => ({
      text: `MOVE ${ITEM[p.item].name} off ${UNIT[p.from].name} onto ${UNIT[p.to].name}`,
      why: s.moveItemWhy(ITEM[p.item], p.from, p.to),
      move: { kind: "item" as const, from: p.from, to: p.to, item: p.item }
    }));
    // Advisory only for moves onto a real holder (Jhin, Thresh, ...); a temp -> temp shuffle is not worth a Reforger.
    const later = plan
      .slice(have)
      .filter((p) => s
        .TEMP_HOLDERS
        .indexOf(p.to) < 0);
    return notes.concat(s.reforgerAdvice(later, have));
  }

  /** Why `uid` cannot take one more of these BiS items right now (null when nothing blocks it). */
  holderBlock(st: CoachState, virt: CoachState, uid: string, iids: string[], compId: string | null): string | null {
    const s = set19JhinStrategy;
    const who = UNIT[uid].name;
    const open = iids.filter((iid) => s.holderAllowed(st, uid, iid));

    if (!open.length) {
      const have = iids.filter((iid) => s.wearsItem(st, uid, iid))[0];
      return have
        ? `${who} already has ${ITEM[have].name}`
        : `${who} waits for its priority holder`;
    }

    const holdsOne = !!compId && worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    if (holdsOne)
      return `${who} already holds one`;

    if (freeSlots(virt, uid) <= 0)
      return `${who} has no free slot`;

    if (compId) {
      const clash = s
        .residentComps(virt, uid)
        .filter((r) => s.combinesInto(compId, r) != null)[0];

      if (clash) {
        const made = ITEM[String(s.combinesInto(compId, clash))];
        return `${who} holds ${compFull(clash)}, would auto-combine into ${made
          ? made.name
          : "an unintended item"}`;
      }

    }

    return null;
  }

  /**
   * The BiS item and holder a benched piece is being kept for: the first holder (owned and on the board first,
   * then any listing holder) whose BiS list uses the piece and does not wear that item yet. null when no
   * holder's list can use it.
   */
  holdTarget(st: CoachState, compId: string | null, itemId: string | null): { item: ItemDef; unit: string } | null {
    const s = set19JhinStrategy;
    const holders = s
      .ITEM_PRIO
      .concat(s.TEMP_HOLDERS);
    const hits: Array<{ item: ItemDef; unit: string; rank: number }> = [];
    holders.forEach((uid) => {
      if (!UNIT[uid])
        return;

      s
        .bisOf(uid)
        .forEach((iid) => {
        const row = ITEM[iid];
        const wants = compId
          ? (!!row && (row.a === compId || row.b === compId))
          : iid === itemId;

        if (!row || row.emblem || !wants || s.wearsItem(st, uid, iid))
          return;

        // 0: on the board with a free slot, 1: not on the board yet (waiting for the unit), 2: on the board but full.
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

  /** HOLD line reason: what the piece is kept for ("for Gargoyle Stoneplate on Nasus") plus what is blocking it right now. */
  holdWhy(st: CoachState, virt: CoachState, compId: string | null, itemId: string | null): string {
    const s = set19JhinStrategy;
    const blocker = s.holdBlocker(st, virt, compId, itemId);
    const target = s.holdTarget(st, compId, itemId);
    return (!target || !blocker || blocker.indexOf("for ") === 0)
      ? blocker
      : `for ${target
        .item
        .name} on ${UNIT[target.unit].name} — ${blocker}`;
  }

  /** What stops a bench component or finished item from being placed right now (no PLACE/COMBINE line covers it). */
  holdBlocker(st: CoachState, virt: CoachState, compId: string | null, itemId: string | null): string {
    const s = set19JhinStrategy;
    const fallback = "no valid holder yet — keep it for the next BiS item";
    const holders = s
      .ITEM_PRIO
      .concat(s.TEMP_HOLDERS);
    const it = itemId
      ? ITEM[itemId]
      : null;

    if (it && it.emblem)
      return (it.id === "s19-slayer")
        ? "for Slayer Emblem on Jhin — Jhin takes it once he wears Infinity Edge + Last Whisper (or Vladimir with Blue Buff + Morellonomicon)"
        : `no use yet — this comp only uses the Slayer Emblem, keep the ${it.name} for another comp`;

    if (it && it.artifact)
      return "no use yet — this comp's artifact plan is Gold Collector or Fishbones on Jhin";

    if (it && s
      .TACT_ITEMS
      .indexOf(it.id) >= 0)
      return "no owned holder on your board has a free slot";

    if (compId === "spatula" || compId === "pan") {
      const pieces = (st
        .comps
        .spatula || 0) + (st
        .comps
        .pan || 0);
      return (pieces >= 2)
        ? "no owned holder on your board has a free slot for the Tactician's item"
        : "waiting for a second Spatula / Frying Pan for a Tactician's item";
    }

    const usable = (iid: string): boolean => {
      const row = ITEM[iid];
      return !!row && !row.emblem && (compId
        ? (row.a === compId || row.b === compId)
        : row.id === itemId);
    };
    const listing = holders.filter((uid) => !!UNIT[uid] && s
      .bisOf(uid)
      .some(usable));

    const anyHolder = holders.some((uid) => s.holderGate(st, uid));
    if (!anyHolder)
      return "no unit that can carry items is on your board yet";

    if (!listing.length)
      return compId
        ? "no use yet — no BiS item for your current holders uses it"
        : "no use yet — no holder on your board lists it as BiS";

    const target = s.holdTarget(st, compId, itemId);

    if (target && s.holderGate(st, target.unit)) {
      const block = s.holderBlock(st, virt, target.unit, [target
        .item
        .id], compId);
      return block || fallback;
    }

    if (target)
      return s.owns(st, target.unit)
        ? `${UNIT[target.unit].name} is not on your board yet`
        : `waiting for ${UNIT[target.unit].name}`;

    const live = listing.filter((uid) => s.holderGate(st, uid));

    if (!live.length) {
      const next = listing[0];
      return s.owns(st, next)
        ? `${UNIT[next].name} is not on your board yet`
        : `waiting for ${UNIT[next].name}`;
    }

    const reasons: string[] = [];
    live.forEach((uid) => {
      const why = s.holderBlock(st, virt, uid, s.bisOf(uid).filter(usable), compId);
      if (why && reasons.indexOf(why) < 0)
        reasons.push(why);
    });
    return reasons.length
      ? reasons
        .slice(0, 2)
        .join("; ")
      : fallback;
  }

  suggestedActions(
    st: CoachState,
    focus: DecideResult,
    spots: PlacementNotes,
    mistakes: CoachNote[],
    built: SuggestBuildsResult
  ): SuggestedAction[] {
    const s = set19JhinStrategy;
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
        || /^MOVE .+ to row \d/.test(t) || /^PLACE .+ on the board$/.test(t))
        ? "board"
        : (/^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t)
        || /^REMOVE /.test(t))
        ? "items"
        : (craft != null || place || /^COMBINE\b/.test(t) || /^PLACE\b/.test(t))
        ? "craft"
        : (/^(PLAY|BUILD|ORDER|STRATEGY|Do not buy XP)\b/.test(t) || /^PIVOT to /i.test(t))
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
      return craftLine(b.item, b.unitName, null);
    }
    const reservedGear = sanitizeGear(st.gear);
    /** Copies of each bench piece ("comp:id" / "item:id") that a PLACE / COMBINE line already covers; any other copy gets a HOLD line. */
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
      if (!b.have || !s.onSuggestedBoard(st, b.unit))
        return;

      add(craftText(b), i, null, null, s.combineWhy(b.note, b.item, b.unit));

      if (b.item) {
        const rec = recipeOf(b.item) || { a: b
          .item
          .a, b: b
          .item
          .b };
        cover(`comp:${rec.a}`);
        cover(`comp:${rec.b}`);
        reserveSlot(b.unit, { kind: "item", id: b
          .item
          .id });
      }

    });
    (built.places || []).forEach((p) => {
      if (!p.unit || !s.holderGate(st, p.unit))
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
      const onUnit = worn(st, p.unit).some((e) => e.kind === "comp" && e.id === p.comp);
      if (onUnit)
        return;

      // Defensive: reservedGear holds worn comps plus comps already advised in this pass; never pair two that auto-combine.
      const resident = (reservedGear[p.unit] || [])
        .filter((e): e is Equip => !!e && e.kind === "comp")
        .map((e) => e.id);
      if (s.wouldAutoCombine(p.comp, resident))
        return;

      if (!fromBench && !fromLoot) {
        // The component is already worn by another unit. Relocating it is a MOVE and needs a Reforger; with none, say nothing.
        const holder = activeUnits().filter((u) => u.id !== p.unit && worn(st, u.id).some((e) => e.kind === "comp" && e.id === p.comp))[0];
        if (!holder || num(st.reforger, 0) < 1)
          return;

        add(`MOVE ${full} off ${UNIT[holder.id].name} onto ${UNIT[p.unit].name}`, null,
          { comp: p.comp, unit: p.unit, from: holder.id }, null, s.betterFitWhy(p.comp, p.unit, st));
        reserveSlot(p.unit, { kind: "comp", id: p.comp });
        return;
      }

      add(`PLACE ${full} on ${UNIT[p.unit].name}`, null, place, null, s.placeCompWhy(p.comp, p.unit, p.why, st));
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
      cover(`comp:${p.comp}`);
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item")
        return;

      const it = ITEM[eq.id];
      if (!it)
        return;

      const dest = s.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || !s.holderGate(st, dest))
        return;

      if (freeSlots(virt, dest) <= 0)
        return;

      add(`PLACE ${it.name} on ${UNIT[dest].name}`, null, { loot: i, unit: dest }, null, s.placeItemWhy(it, dest, st));
      reserveSlot(dest, { kind: "item", id: it.id });
      cover(`item:${it.id}`);
    });
    // Every benched component / loot piece gets an action above or an explicit HOLD line here (STRATEGY section).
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
      // A PLACE / COMBINE line covers one copy; every copy left over gets a HOLD line (one line per distinct id).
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
    // First obtained this round: BENCH (make room) then PLACE on the board; added before the plain BENCH notes so the reason wins.
    const fresh = s.newUnitBoardLines(st);
    fresh
      .bench
      .forEach((row) => { add(row.text, null, null, null, row.why); });
    fresh
      .place
      .forEach((row) => { add(row.text, null, null, null, row.why); });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets
      .hp
      .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }

  rankAugments(_st: CoachState): string[] {
    return [
      "swordsmith",
      "swordsmith-ii",
      "sword-overflow",
      "classical-circlet",
      "immortalized-in-theater",
      "epic-rolldown",
      "deadlier-blades",
      "focused-fire",
      "good-fourtune"
    ];
  }
}
const set19JhinStrategy = new Set19JhinStrategy();

registerStrategy("set19", {
  id: "jhin",
  name: "Jazz Jhin",
  hideableOrderPatterns: ["^\\s*ORDER:\\s*Unlock (Galio|Smeech)\\b"],
  actionCompIconsOnly: true,
  orderSlamUnitOwnership: true,
  tracksAcquisition: true,
  rankOrder: set19JhinStrategy.STRIP_ORDER,
  itemPrio: set19JhinStrategy.ITEM_PRIO,
  star3: set19JhinStrategy.STAR3,
  front: set19JhinStrategy.FRONT,
  tankIds: set19JhinStrategy.TANK_IDS,
  carryIds: set19JhinStrategy.CARRY_IDS,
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
  buyXpLine: set19JhinStrategy.buyXpLine,
  preferredComponentIds: set19JhinStrategy.preferredComponentIds,
  guidanceNeeds: set19JhinStrategy.guidanceNeeds,
  rankAugments: set19JhinStrategy.rankAugments,
  /* Raw tactics.tools values (TFT Academy Jazz Jhin alternatives). No ranked order beyond Academy listing Gold Collector first. */
  artifacts: [
    { name: "Gold Collector", icon: "../assets/artifact-generic.png", holder: "Jhin", note: "Raw tactics.tools values: 0.4 attack damage, 0.2 crit chance, 0.12 execute threshold and a 0.33 gold drop chance." },
    { name: "Fishbones", icon: "../assets/artifact-generic.png", holder: "Jhin", note: "Raw tactics.tools values: 1.25 attack speed, 0.25 attack damage and 2 extra attack range." }
  ]
});
