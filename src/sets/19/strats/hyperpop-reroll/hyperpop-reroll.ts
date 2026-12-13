/* Set 19 — Hyperpop Reroll strategy (Comp A, "Hype Train").
   Comp A from req/set19-strategy.md. Pivot tips are STRATEGY-only (never auto-switch).
   No Contested field / checkbox — pivots use board / stage state plus a text scout line.
   PROVISIONAL: refresh ~Dec 15 (patch 19.2) with live MetaTFT / Blitz data.

   ITEM ASSIGNMENT ALGORITHM (assignItems — source of truth for crafts / MOVEs):
   1. Only owned, unlocked units on the board can hold items. Bench never gets crafts; sell targets never get crafts.
   2. Holder priority: Ziggs > Kobuko > Teemo > Seraphine > Tristana. Lulu / Garen / Swain are leftovers —
      they receive non-tank crafts only when every higher-priority holder on the board already has 3 items.
   3. Fill a holder to 3 before the next holder of the same type:
        Damage line: Ziggs → Teemo (if owned) → Seraphine → Tristana
        Tank line:   Kobuko first (then Swain / Garen once Kobuko is full — even if carries still have slots)
   4. Damage items (rb, jg, flail, nashor, dcap, shojin, morello, void, ie, lw) follow the damage line.
      Tank items (visage, warmog, gargoyle, bramble, claw) go to Kobuko first, then leftover tanks.
   5. BiS (PROVISIONAL ~Dec 15 / 19.2): Ziggs rb/jg/flail; Kobuko visage+2×gargoyle (fallback bramble/claw);
      Teemo nashor/jg/flail; Seraphine shojin/morello/void; Tristana ie/lw/shojin.
   6. Prefer crafting a holder's missing BiS when comps exist; else best craftable item of that type.
   7. Carries may not hold duplicates; Kobuko may (e.g. 2× Gargoyle).
   8. 2★ Ziggs with 0 finished items: top rec is slam any craftable finished item (unlocks Kobuko).
   9. Never MOVE items off Ziggs onto a lower-priority holder (Ziggs > Kobuko > Teemo > Seraphine > Tristana).
      Teemo fills missing BiS from crafts / leftovers / lower holders — not from Ziggs.
  10. If Ziggs is only on the bench, recommend fielding him; Garen/Swain may hold a temporary craft only
      when no primary is on the board.
*/
class Set19HyperpopRerollStrategy extends StrategyBase implements Strategy {
  id = "hyperpop-reroll";
  name = "Hyperpop Reroll";

  get STAR3() { return hyperpopRerollConstants.STAR3; }
  get BOARD_PRIO() { return hyperpopRerollConstants.BOARD_PRIO; }
  get ITEM_PRIO() { return hyperpopRerollConstants.ITEM_PRIO; }
  get PRIMARY_ITEM_HOLDERS() { return hyperpopRerollConstants.PRIMARY_ITEM_HOLDERS; }
  get LEFTOVER_ITEM_HOLDERS() { return hyperpopRerollConstants.LEFTOVER_ITEM_HOLDERS; }
  get FRONT() { return hyperpopRerollConstants.FRONT; }
  get TANK_IDS() { return hyperpopRerollConstants.TANK_IDS; }
  get CARRY_IDS() { return hyperpopRerollConstants.CARRY_IDS; }
  get EARLY_CARRY() { return hyperpopRerollConstants.EARLY_CARRY; }
  get DAMAGE_ITEM_IDS() { return hyperpopRerollConstants.DAMAGE_ITEM_IDS; }
  get TANK_ITEM_IDS() { return hyperpopRerollConstants.TANK_ITEM_IDS; }
  get TANK_COMP_IDS() { return hyperpopRerollConstants.TANK_COMP_IDS; }
  get HOLDER_TIEBREAK() { return hyperpopRerollConstants.HOLDER_TIEBREAK; }
  get BIS() { return hyperpopRerollConstants.BIS; }

  saveLine(gold: number, floor: number) {
    return hyperpopLevelingPolicy.saveLine(gold, floor);
  }
  buyXpLine(st: CoachState, target: number, opts?: BuyXpOpts) {
    return hyperpopLevelingPolicy.buyXpLine(st, target, opts);
  }
  /**
   * Augment priority for Hyperpop lv5 slow-roll (patch 19.1).
   * Lead with LUM.GG Kobuko Hyperpop S-tier (Dec 2026): Pandora's Bench, reroll.exe,
   * Rare Collection, Bonus Gifts / +, Prismatic Ticket, Cloning — then other reroll /
   * economy picks. Emblem augments sit lower (5 Hyperpop does not need the emblem).
   */
  rankAugments(_st: CoachState): string[] {
    return [
      "reroll-exe",
      "pandoras-bench",
      "rare-collection",
      "bonus-gifts-plus",
      "bonus-gifts",
      "prismatic-ticket",
      "cloning",
      "calculated-loss",
      "rolling-for-days",
      "trade-sector-plus",
      "trade-sector",
      "all-that-shimmers-plus",
      "all-that-shimmers",
      "slightly-magic-roll",
      "patience-is-a-virtue",
      "keeping-tempo",
      "commerce-core",
      "booster-pack-plus-plus",
      "booster-pack-plus",
      "booster-pack",
      "slammin-plus",
      "slammin",
      "branching-out-plus",
      "branching-out",
      "the-trait-tree-plus",
      "the-trait-tree",
      "silver-destiny-plus-plus",
      "silver-destiny-plus",
      "silver-destiny",
      "epoch-plus",
      "epoch"
    ];
  }
  rollUntilLine(unitName: string, floor: number, gold: number, interestOff?: boolean) {
    return hyperpopLevelingPolicy.rollUntilLine(unitName, floor, gold, interestOff);
  }
  orderLines(st: CoachState, stage: string, level: number, opts: { noXpGate: boolean }) {
    return hyperpopLevelingPolicy.orderLines(st, stage, level, opts);
  }
  decide(st: CoachState) {
    return hyperpopLevelingPolicy.decide(st);
  }
  /** Base order of GUIDANCE Components: the live component-picks policy (completes-an-item weighted x3). */
  preferredComponentIds(st: CoachState, limit?: number) {
    return hyperpopComponentPicksPolicy.preferredComponentIds(st, limit);
  }
  /** GUIDANCE needs: missing BiS per counted holder (slot order, worn copies and full holders already removed). */
  guidanceNeeds(st: CoachState): GuidanceNeed[] {
    const out: GuidanceNeed[] = [];
    hyperpopComponentPicksPolicy
      .countedHolders(st)
      .forEach((uid) => {
        hyperpopComponentPicksPolicy
          .missingRecipes(st, uid)
          .forEach((m) => {
            out.push({ unitId: uid, itemId: m.itemId, tier: m.fallback
              ? 1
              : 0 });
          });
      });
    return out;
  }
  ionicOpenerReady(st: CoachState) {
    return hyperpopPivotPolicy.ionicOpenerReady(st);
  }
  jhinOpenerReady(st: CoachState) {
    return hyperpopPivotPolicy.jhinOpenerReady(st);
  }
  pivotReason(st: CoachState, ecl: EclipsePlan) {
    return hyperpopPivotPolicy.pivotReason(st, ecl);
  }
  jazzPivotReason(st: CoachState) {
    return hyperpopPivotPolicy.jazzPivotReason(st);
  }
  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean) {
    return hyperpopPivotPolicy.eclipsePlan(owned, _spat, _tear, stage, _emblemWorn);
  }
  star3Target(st: CoachState, miss: string) {
    return hyperpopPivotPolicy.star3Target(st, miss);
  }
  traitCounts(owned: string[], extra?: TraitBonus | null | undefined) {
    return hyperpopPivotPolicy.traitCounts(owned, extra);
  }
  isTankComp(compId: string) {
    return hyperpopComponentsPolicy.isTankComp(compId);
  }
  compBuildsAnyBis(st: CoachState, uid: string, compId: string) {
    return hyperpopComponentsPolicy.compBuildsAnyBis(st, uid, compId);
  }
  compBuildsNextBis(st: CoachState, uid: string, compId: string) {
    return hyperpopComponentsPolicy.compBuildsNextBis(st, uid, compId);
  }
  compHolderPrio(st: CoachState, compId: string) {
    return hyperpopComponentsPolicy.compHolderPrio(st, compId);
  }
  boardSlotKey(st: CoachState, uid: string) {
    return hyperpopComponentsPolicy.boardSlotKey(st, uid);
  }
  compHolderScore(st: CoachState, uid: string, compId: string) {
    return hyperpopComponentsPolicy.compHolderScore(st, uid, compId);
  }
  bestHolder(compId: string, st: CoachState, _eclipse: EclipsePlan, slots: SlotMap | null | undefined, pending?: Record<string, string[]> | null) {
    return hyperpopComponentsPolicy.bestHolder(compId, st, _eclipse, slots, pending);
  }
  compMoveDest(compId: string, fromId: string, st: CoachState) {
    return hyperpopComponentsPolicy.compMoveDest(compId, fromId, st);
  }
  reversesAfterEquip(st: CoachState, destId: string, eqId: string, kind: "comp" | "item") {
    return hyperpopComponentsPolicy.reversesAfterEquip(st, destId, eqId, kind);
  }
  suggestBuilds(st: CoachState, _eclipse: EclipsePlan) {
    return hyperpopComponentsPolicy.suggestBuilds(st, _eclipse);
  }
  placeCompWhy(compId: string, unitId: string, hint: string, st: CoachState) {
    return hyperpopComponentsPolicy.placeCompWhy(compId, unitId, hint, st);
  }
  combineWhy(note: string | null | undefined, item: ItemDef | null | undefined, unitId: string | null | undefined) {
    return hyperpopComponentsPolicy.combineWhy(note, item, unitId);
  }
  itemPrioFor(st: CoachState) {
    return hyperpopItemsPolicy.itemPrioFor(st);
  }
  isPrimaryItemHolder(uid: string) {
    return hyperpopItemsPolicy.isPrimaryItemHolder(uid);
  }
  isCarryItemHolder(uid: string) {
    return hyperpopItemsPolicy.isCarryItemHolder(uid);
  }
  allowsDuplicateItem(uid: string, _iid: string) {
    return hyperpopItemsPolicy.allowsDuplicateItem(uid, _iid);
  }
  maxItemCopies(uid: string, iid: string) {
    return hyperpopItemsPolicy.maxItemCopies(uid, iid);
  }
  wornItemCopies(st: CoachState, uid: string, iid: string) {
    return hyperpopItemsPolicy.wornItemCopies(st, uid, iid);
  }
  completedItemCount(st: CoachState, uid: string) {
    return hyperpopItemsPolicy.completedItemCount(st, uid);
  }
  primariesFullForLeftovers(st: CoachState) {
    return hyperpopItemsPolicy.primariesFullForLeftovers(st);
  }
  unitAcceptsItem(st: CoachState, uid: string, iid?: string | null) {
    return hyperpopItemsPolicy.unitAcceptsItem(st, uid, iid);
  }
  holdsItemAtCap(st: CoachState, uid: string, iid: string) {
    return hyperpopItemsPolicy.holdsItemAtCap(st, uid, iid);
  }
  isDamageItem(iid: string) {
    return hyperpopItemsPolicy.isDamageItem(iid);
  }
  isTankItem(iid: string) {
    return hyperpopItemsPolicy.isTankItem(iid);
  }
  assignItems(input: HyperpopAssignInput) {
    return hyperpopItemsPolicy.assignItems(input);
  }
  assignItemsFromState(st: CoachState, sellIds?: string[]) {
    return hyperpopItemsPolicy.assignItemsFromState(st, sellIds);
  }
  holderBisList(uid: string) {
    return hyperpopItemsPolicy.holderBisList(uid);
  }
  holderKeepsItem(uid: string, iid: string) {
    return hyperpopItemsPolicy.holderKeepsItem(uid, iid);
  }
  nextMissingBis(st: CoachState, uid: string) {
    return hyperpopItemsPolicy.nextMissingBis(st, uid);
  }
  reforgerCount(st: CoachState) {
    return hyperpopItemsPolicy.reforgerCount(st);
  }
  cloneEquipState(st: CoachState) {
    return hyperpopItemsPolicy.cloneEquipState(st);
  }
  applyCompPlace(st: CoachState, compId: string, unitId: string, lootIndex?: number | null) {
    return hyperpopItemsPolicy.applyCompPlace(st, compId, unitId, lootIndex);
  }
  applyGearMove(st: CoachState, fromId: string, toId: string | null, eqId: string) {
    return hyperpopItemsPolicy.applyGearMove(st, fromId, toId, eqId);
  }
  canMoveItem(st: CoachState, fromId: string, toId: string, iid: string) {
    return hyperpopItemsPolicy.canMoveItem(st, fromId, toId, iid);
  }
  ziggsCompletedCount(st: CoachState) {
    return hyperpopItemsPolicy.ziggsCompletedCount(st);
  }
  needsKobukoUnlockItem(st: CoachState) {
    return hyperpopItemsPolicy.needsKobukoUnlockItem(st);
  }
  ziggsKeepsEarlyAp(st: CoachState) {
    return hyperpopItemsPolicy.ziggsKeepsEarlyAp(st);
  }
  kobukoCompletedCount(st: CoachState) {
    return hyperpopItemsPolicy.kobukoCompletedCount(st);
  }
  kobukoKeepsItemsUntilFull(st: CoachState) {
    return hyperpopItemsPolicy.kobukoKeepsItemsUntilFull(st);
  }
  canHoldEmblemTrait(uid: string, it: ItemDef | null | undefined) {
    return hyperpopItemsPolicy.canHoldEmblemTrait(uid, it);
  }
  emblemBonus(st: CoachState) {
    return hyperpopItemsPolicy.emblemBonus(st);
  }
  itemRank(uid: string, iid: string) {
    return hyperpopItemsPolicy.itemRank(uid, iid);
  }
  upgradeOff(st: CoachState, uid: string, incomingId: string | null | undefined) {
    return hyperpopItemsPolicy.upgradeOff(st, uid, incomingId);
  }
  holderScore(uid: string, it: ItemDef, st: CoachState, fromId?: string | null, extraZiggs?: number) {
    return hyperpopItemsPolicy.holderScore(uid, it, st, fromId, extraZiggs);
  }
  emblemCandidates(it: ItemDef, st: CoachState, fromId: string | null, claimed: ClaimMap, ignoreSlots: boolean) {
    return hyperpopItemsPolicy.emblemCandidates(it, st, fromId, claimed, ignoreSlots);
  }
  emblemAction(it: ItemDef, st: CoachState, lootIndex: number, eclipse: EclipsePlan) {
    return hyperpopItemsPolicy.emblemAction(it, st, lootIndex, eclipse);
  }
  completedLootAction(it: ItemDef, st: CoachState, lootIndex: number, eclipse: EclipsePlan) {
    return hyperpopItemsPolicy.completedLootAction(it, st, lootIndex, eclipse);
  }
  emblemWhy(it: ItemDef, dest: string) {
    return hyperpopItemsPolicy.emblemWhy(it, dest);
  }
  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap) {
    return hyperpopItemsPolicy.itemDest(it, fromId, st, _eclipse, claimed);
  }
  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap) {
    return hyperpopItemsPolicy.relocateDest(st, it, fromId, eclipse, claimed);
  }
  rankedWhy(uid: string, iid: string) {
    return hyperpopItemsPolicy.rankedWhy(uid, iid);
  }
  placeItemWhy(it: ItemDef, dest: string | null, st: CoachState) {
    return hyperpopItemsPolicy.placeItemWhy(it, dest, st);
  }
  moveItemWhy(it: ItemDef, fromId: string, destId: string | null) {
    return hyperpopItemsPolicy.moveItemWhy(it, fromId, destId);
  }
  swapOffClause(st: CoachState, uid: string, offId: string, eclipse: EclipsePlan) {
    return hyperpopItemsPolicy.swapOffClause(st, uid, offId, eclipse);
  }
  itemNotes(st: CoachState) {
    return hyperpopItemsPolicy.itemNotes(st);
  }

  traitIds(name: string): string[] {
    const setDef = findSet("set19");
    const row = setDef && (setDef.traits || []).filter((t) => t.name === name)[0];
    return row
      ? row
        .ids
        .slice()
      : [];
  }
  HYPERPOP: string[] = this.traitIds("Hyperpop");
  FRONTMAN: string[] = this.traitIds("Frontman");
  CHOREOGRAPHER: string[] = this.traitIds("Choreographer");
  ARCANIST: string[] = this.traitIds("Arcanist");

  // Positioning (PivotTFT / METAsrc Dec 2026, PROVISIONAL):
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

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19HyperpopRerollStrategy.BOARD_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id]);
  }

  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st)
      return out;

    const pool = ownedPlacedPool(st, st.placed || []);
    set19HyperpopRerollStrategy
      .selectForBoard(pool, boardCap(st), set19HyperpopRerollStrategy.BOARD_PRIO)
      .forEach((p) => { out[p.id] = true; });
    return out;
  }

  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = set19HyperpopRerollStrategy.suggestedBoardIds(st);
    return (!Object
      .keys(board)
      .length)
      ? (st.stars[id] || 0) > 0
      : !!board[id];
  }

  /**
   * Units that may receive items right now.
   * Suggested-board units always qualify. Fielded leftover tanks (Swain/Garen/Lulu)
   * also qualify so tank overflow (e.g. Dragon's Claw) is not parked when the player
   * kept Swain instead of Seraphine on a tight level-6 board.
   */
  canReceiveItems(st: CoachState, id: string): boolean {
    return (set19HyperpopRerollStrategy.onSuggestedBoard(st, id))
      ? true
      : (!(st.stars[id] > 0))
      ? false
      : (set19HyperpopRerollStrategy
      .LEFTOVER_ITEM_HOLDERS
      .indexOf(id) < 0)
      ? false
      : (st.placed || []).some((p) => p && p.id === id);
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
    const frontSelected = selected.filter((p) => set19HyperpopRerollStrategy
      .FRONT
      .indexOf(p.id) >= 0);
    frontSelected.sort((a, b) => {
      const ca = (set19HyperpopRerollStrategy.POS_FRONT[a.id] && set19HyperpopRerollStrategy.POS_FRONT[a.id][1]) || 3;
      const cb = (set19HyperpopRerollStrategy.POS_FRONT[b.id] && set19HyperpopRerollStrategy.POS_FRONT[b.id][1]) || 3;
      return ca - cb;
    });
    const frontCols = colsCentered(frontSelected.length);
    const frontColById: Record<string, number> = {};
    frontSelected.forEach((p, i) => { frontColById[p.id] = frontCols[i]; });
    const backSelected = selected.filter((p) => set19HyperpopRerollStrategy
      .FRONT
      .indexOf(p.id) < 0);
    backSelected.sort((a, b) => {
      let ca = (layout[a.id] && layout[a.id][1]);
      let cb = (layout[b.id] && layout[b.id][1]);
      if (ca === undefined)
        ca = 3;

      if (cb === undefined)
        cb = 3;

      return cb - ca; // higher col first (back corner right)
    });
    const order = selected
      .slice()
      .sort((a, b) => {
      let pa = set19HyperpopRerollStrategy
        .BOARD_PRIO
        .indexOf(a.id);
      if (pa < 0)
        pa = BOARD_PRIO_NONE;

      let pb = set19HyperpopRerollStrategy
        .BOARD_PRIO
        .indexOf(b.id);
      if (pb < 0)
        pb = BOARD_PRIO_NONE;

      return pa - pb;
    });
    order.forEach((p) => {
      const ideal = layout[p.id];

      if (set19HyperpopRerollStrategy
        .FRONT
        .indexOf(p.id) >= 0 && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]]))
          return;
      }

      if (ideal && placeAt(p, ideal))
        return;

      let row = set19HyperpopRerollStrategy
        .FRONT
        .indexOf(p.id) >= 0
        ? 0
        : 3;
      if (ideal)
        row = ideal[0];

      if (set19HyperpopRerollStrategy
        .FRONT
        .indexOf(p.id) >= 0)
        row = 0;

      if (set19HyperpopRerollStrategy
        .CARRY_IDS
        .indexOf(p.id) >= 0 || set19HyperpopRerollStrategy
        .EARLY_CARRY
        .indexOf(p.id) >= 0) {
        if (row === 0)
          row = 3;
      }

      let empty = firstEmpty(out, ideal || [row, 3]);

      if (empty) {

        if (set19HyperpopRerollStrategy
          .FRONT
          .indexOf(p.id) >= 0 && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        if ((set19HyperpopRerollStrategy
          .CARRY_IDS
          .indexOf(p.id) >= 0 || set19HyperpopRerollStrategy
          .EARLY_CARRY
          .indexOf(p.id) >= 0) && empty[0] === 0) {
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
      set19HyperpopRerollStrategy
        .suggestPositions(placed, st)
        .forEach((p) => { idealById[p.id] = p; });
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

    set19HyperpopRerollStrategy
      .CARRY_IDS
      .concat(set19HyperpopRerollStrategy.EARLY_CARRY, ["lulu"])
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] === 0) {
        notes.push(`MOVE ${  UNIT[id].name  } to the back row`);
        bad[id] = true;
      }

    });
    set19HyperpopRerollStrategy
      .FRONT
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] !== 0 && !bad[id]) {
        notes.push(`MOVE ${  UNIT[id].name  } to the front row`);
        bad[id] = true;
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

      notes.push(`MOVE ${  UNIT[id].name  } to row ${  want.pos[0] + 1  }, column ${  want.pos[1] + 1}`);
      bad[id] = true;
    });
    return { notes: notes, bad: bad };
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }

  hasLunarEmblem(_st: CoachState): boolean {
    return false;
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
      // A priced LEVEL (with its 50-gold floor note) keeps the top-of-ACTIONS slot it had when it said "spend everything to level".
      return (/Under \d+ HP|spend everything|spend to stabilize/i.test(t) || /^LEVEL to \d+ now \(\d+ gold\)/.test(t))
        ? "hp"
        : (/^BENCH\b/.test(t) || /^MOVE .+ to (the )?(front|back) row/.test(t)
        || /^MOVE .+ to row \d/.test(t))
        ? "board"
        : (/^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t)
        || /^SWAP .+ off /.test(t) || /^REMOVE /.test(t))
        ? "items"
        : (craft != null)
        ? "craft"
        : (place)
        ? "craft"
        : (/^COMBINE\b/.test(t))
        ? "craft"
        : (/^PLACE\b/.test(t))
        ? "craft"
        : (/^(PUT|PARK)\b/.test(t))
        ? "craft"
        : (/^BUILD\b/.test(t) || /^STRATEGY:/i.test(t) || /^ORDER:/i.test(t))
        ? "later"
        : (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t))
        ? "econ"
        : (/^STAY\b/.test(t))
        ? "econ"
        : (/^BUY every/i.test(t))
        ? "econ"
        : (/^PUT one item/i.test(t))
        ? "econ"
        : (/^2-star Ziggs/i.test(t))
        ? "econ"
        : (/^Field Kobuko/i.test(t))
        ? "econ"
        : (/^Do not (push|buy XP)/i.test(t))
        ? "econ"
        : (/^Stabilize at/i.test(t))
        ? "econ"
        : (/^Stay at 7/i.test(t))
        ? "econ"
        : (/^Do \d+ rerolls/i.test(t))
        ? "econ"
        : (/^Play the board/i.test(t))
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
        reserveSlot(b.unit, { kind: "item", id: b
          .item
          .id });
    });
    /** Components itemNotes MOVEs onto each unit this pass (a MOVE is a component arrival like a PLACE). */
    const movingIn: Record<string, string[]> = {};
    (mistakes || []).forEach((raw) => {
      const mv = noteMove(raw);
      if (mv && mv.kind === "item" && mv.to && !ITEM[mv.item])
        movingIn[mv.to] = (movingIn[mv.to] || []).concat([mv.item]);
    });
    (built.places || []).forEach((p) => {
      const full = compFull(p.comp);
      // No valid BiS target — HOLD the component on the bench (never PLACE on leftovers).

      if (!p.unit) {
        const held = /^HOLD on bench(?:: (.+))?$/i.exec(p.why || "");
        if (held)
          add(`HOLD ${  full  } on bench`, null, null, null, held[1] || null);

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

      // Defensive auto-combine guard: reservedGear holds worn comps plus comps already advised in this pass,
      // and component MOVEs from itemNotes (added later in this function) also land beside them.
      const inbound = (movingIn[p.unit] || []).slice();
      const selfMove = inbound.indexOf(p.comp);
      // A worn component relocating here is the same MOVE itemNotes already lists; it is not its own neighbour.
      if (selfMove >= 0 && !fromBench && !fromLoot)
        inbound.splice(selfMove, 1);

      const resident = (reservedGear[p.unit] || [])
        .filter((e): e is Equip => !!e && e.kind === "comp")
        .map((e) => e.id)
        .concat(inbound);
      const clash = set19AutoCombine.clash(p.comp, resident, (iid) => hyperpopComponentsPolicy.isIntendedResult(st, p.unit, iid));

      if (clash) {
        if (fromBench || fromLoot)
          add(`HOLD ${  full  } on bench`, null, null, null, hyperpopComponentsPolicy.clashHoldWhy(st, p.unit, p.comp, clash));

        return;
      }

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
          reserveSlot(em
            .place
            .unit, { kind: "item", id: it.id });

        return;
      }

      const advice = set19HyperpopRerollStrategy.completedLootAction(it, virt, i, focus.eclipse);
      add(advice.text, null, advice.place, null, advice.why);
      if (advice.place)
        reserveSlot(advice
          .place
          .unit, { kind: "item", id: it.id });
    });
    (mistakes || []).forEach((raw) => {
      add(noteText(raw), null, null, noteMove(raw), noteWhy(raw));
    });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets
      .hp
      .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }

}
const set19HyperpopRerollStrategy = new Set19HyperpopRerollStrategy();

registerStrategy("set19", {
  id: "hyperpop-reroll",
  name: "Hyperpop Reroll",
  hideableOrderPatterns: ["^\\s*ORDER:\\s*Unlock Seraphine\\b"],
  hideableActionPatterns: ["\\bunlock Seraphine\\b"],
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
  preferredComponentIds: set19HyperpopRerollStrategy.preferredComponentIds,
  guidanceNeeds: set19HyperpopRerollStrategy.guidanceNeeds,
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
  buyXpLine: set19HyperpopRerollStrategy.buyXpLine,
  rankAugments: set19HyperpopRerollStrategy.rankAugments,
  /* Hyperpop artifact column, best placement lift first (TFT Flow + MetaBot Ziggs, PROVISIONAL ~Dec 15 / 19.2).
     Holders are units this coach plays. Missing icons use the generic artifact art. */
  artifacts: [
    { name: "Flickerblades", icon: "../assets/artifact-flickerblades.png", holder: "Ziggs", note: "Attacks stack attack speed. Every third attack also adds attack damage and ability power." },
    { name: "Statikk Shiv", icon: "../assets/artifact-statikk-shiv.png", holder: "Ziggs", note: "Every third attack shocks nearby enemies for magic damage." },
    { name: "Gambler's Blade", icon: "../assets/artifact-generic.png", holder: "Ziggs", note: "Attack speed scales with banked gold. Attacks can drop gold." },
    { name: "Lich Bane", icon: "../assets/artifact-generic.png", holder: "Ziggs", note: "First attack after each ability cast deals bonus magic damage." },
    { name: "Wit's End", icon: "../assets/artifact-wits-end.png", holder: "Ziggs", note: "Attacks deal bonus magic damage and heal him." },
    { name: "Lightshield Crest", icon: "../assets/artifact-lightshield-crest.png", holder: "Kobuko", note: "Shields the lowest-health ally based on his armor and magic resist." },
    { name: "The Indomitable", icon: "../assets/artifact-the-indomitable.png", holder: "Kobuko", note: "More health and unstoppable. He pulls his target into melee range." },
    { name: "Infinity Force", icon: "../assets/artifact-infinity-force.png", holder: "Ziggs", note: "A large pile of health, damage, attack speed, and resistances." }
  ]
});
