/* Set 18 — Eclipse strategy (under sets/18/strats/).
   Add another file under sets/18/strats/ and call registerStrategy("set18", …). */
class EclipseStrategy extends StrategyBase implements Strategy {
  id = "eclipse";
  name = "Eclipse";

  /* Strategy-owned: prios, roles, board coords, 3-star targets. Trait unlock lists stay in data.ts. */
  STAR3: string[] = ["kayle", "sejuani", "leona", "shen", "varus"];

  // Board inclusion (do not bench Varus for a 1★ Lunar)
  ECLIPSE_PRIO: string[] = ["kayle", "varus", "sejuani", "leona", "shen", "amumu", "diana", "aphelios", "alune"];

  /**
   * When Eclipse can be fielded now (3 Lunar, or 2 Lunar + emblem/spat+tear) and the board
   * has room for Kayle/Varus/Sejuani/Leona plus the Lunar bodies, prefer Diana/Aphelios/Alune
   * over Shen/Amumu so coaching does not KEEP Shen instead of activating Eclipse.
   */
  ECLIPSE_ACTIVATE_PRIO: string[] = ["kayle", "varus", "sejuani", "leona", "diana", "aphelios", "alune", "shen", "amumu"];

  /** Units strip / recipe matrix order — Solar then Inferno (Shen 4th); not board priority. */
  STRIP_ORDER: string[] = ["kayle", "sejuani", "leona", "shen", "varus", "amumu", "diana", "aphelios", "alune"];

  PIVOT_PRIO: string[] = ["kayle", "varus", "sejuani", "leona", "shen", "amumu", "xayah"];

  // Item craft / place / move (Kayle, then Sejuani, then Varus)
  ITEM_PRIO: string[] = ["kayle", "sejuani", "varus", "leona", "shen", "amumu", "diana", "xayah"];

  /**
   * Lunar Emblem holders: Varus first (adjacent units gain AS from him as Lunar), then tanks.
   * Never prefer Sejuani/Leona/etc. over an already-equipped Varus.
   */
  LUNAR_EMBLEM_PRIO: string[] = ["varus", "sejuani", "leona", "shen", "amumu"];

  FRONT: string[] = ["amumu", "leona", "sejuani", "shen", "diana"];

  TANK_IDS: string[] = ["sejuani", "leona", "shen", "amumu", "diana"];

  CARRY_IDS: string[] = ["kayle", "varus", "xayah"];
   // Aphelios / Alune are Lunar bodies, not item carries
  BACK_LUNAR: string[] = ["aphelios", "alune"];

  LUNAR_BODIES: string[] = ["aphelios", "alune", "diana"];
   // prefer Kayle/Varus; park here only when carries are full

  POS_FRONT: PosMap = { amumu: [0, 1], leona: [0, 2], sejuani: [0, 3], shen: [0, 4], diana: [0, 5] };

  // Standard: Kayle in the back-right corner; Aphelios beside her; Varus on the only other adjacent hex.
  // Varus [2,6] is Kayle-clump only — suggestPositions moves him to row 3 when Kayle is absent.
  POS_STD: PosMap = Object.assign({ kayle: [3, 6], aphelios: [3, 5], varus: [2, 6], alune: [3, 4], xayah: [3, 3] }, this.POS_FRONT);

  // Double Lunar: both Lunars touch Kayle; Varus sits at [2,5] touching both Lunars.
  // Same rule: row-2 Varus is for the Kayle clump; without Kayle he packs on the back row.
  POS_DBL: PosMap = Object.assign({ kayle: [3, 6], aphelios: [3, 5], alune: [2, 6], varus: [2, 5], xayah: [3, 3] }, this.POS_FRONT);

  /* Strategy-owned econ advice (SAVE / BUY XP wording). Game layer keeps XP cost math only. */
  saveLine(gold: number, floor: number): string | null {
    // Interest cap is 50 — never advise banking past that (XP costs etc. must not become SAVE-to-72)
    const target = Math.min(GOLD_INTEREST, Math.max(0, num(floor, 0)));
    // Omit when target is 0 or gold is already at/above the floor (SAVE to 0 is never valid)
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
      : eclipseStrategy.saveLine(gold, cost);
  }

  rollUntilLine(unitName: string, floor: number, gold: number): string | null {

    return (gold > floor)
      ? (!(floor > 0))
        ? `ROLL for ${  unitName  }. Spend all gold`
        : `ROLL for ${  unitName  } until ${  floor  } gold`
      : eclipseStrategy.saveLine(gold, floor);
  }

  /** Bench fodder count for a unit (extra 1★ copies beyond star level), clamped 0–5. */
  extrasOf(st: CoachState, id: string): number {
    const n = Math.floor(Number((st.extras || {})[id]));
    return Number.isFinite(n) && n > 0
      ? Math.min(5, n)
      : 0;
  }

  /** True when a fielded 2★ is one shop copy from 3★ (5 extras). */
  nearThreeStar(st: CoachState, id: string): boolean {
    return (st.stars[id] || 0) === 2 && eclipseStrategy.extrasOf(st, id) >= 5;
  }

  /**
   * STAR3 hunt target. When any owned 2★ has extras > 0, prefer the closest to 3★
   * (extras >= 5 first). When all extras are 0 (default), keep STAR3 list order via missing3
   * so coaching stays unchanged until the player marks bench fodder.
   */
  star3HuntTarget(st: CoachState): string | null {
    const stars = st.stars || {};
    const notDone = eclipseStrategy
      .STAR3
      .filter((id) => (stars[id] || 0) < 3);
    if (!notDone.length)
      return null;

    let best: string | null = null;
    let bestScore = 0;
    for (let i = 0; i < notDone.length; i++) {
      const id = notDone[i];
      const s = stars[id] || 0;
      if (s !== 2)
        continue;

      const x = eclipseStrategy.extrasOf(st, id);
      if (!(x > 0))
        continue;

      // 5 extras = one shop hit from gold; otherwise higher fodder ranks higher.
      const score = x >= 5
        ? EXTRAS_SCORE_SHOP + x
        : EXTRAS_SCORE_BASE + x;

      if (score > bestScore) {
        bestScore = score;
        best = id;
      }

    }
    return (best)
      ? best
      : missing3(stars, eclipseStrategy.STAR3);
  }

  /** ROLL label for a STAR3 unit; appends "(1 away)" when 2★ + 5 extras. */
  star3RollName(st: CoachState, id: string): string {
    const base = `${UNIT[id].name  } 3`;
    return eclipseStrategy.nearThreeStar(st, id)
      ? `${base  } (1 away)`
      : base;
  }

  /* Targeted trait thresholds; unit lists come from set18 traits. */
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
    { name: "Solar", ids: this.traitIds("Solar"), need: 3 },
    { name: "Lunar", ids: this.traitIds("Lunar"), need: 3 },
    { name: "Inferno", ids: this.traitIds("Inferno"), need: 3 },
    { name: "Rapidfire", ids: this.traitIds("Rapidfire"), need: 3 },
    { name: "Defender", ids: this.traitIds("Defender"), need: 2 },
    { name: "Juggernaut", ids: this.traitIds("Juggernaut"), need: 2 },
    { name: "Elderwood", ids: this.traitIds("Elderwood"), need: 3 },
    { name: "Fae", ids: this.traitIds("Fae"), need: 2 }
  ];

  /** Dead Eclipse with Teemo/Alistar → recommend Teemo Reroll (never auto-switches strategy). */
  teemoPivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    const hasTeemoCore = (st
      .stars
      .teemo18 || 0) >= 2 || (st
      .stars
      .alistar || 0) >= 2;

    return (ecl === false && hasTeemoCore)
      ? "PIVOT to Teemo Reroll: Eclipse is dead and you hold Teemo/Alistar (switch STRATEGY to Teemo Reroll)"
      : null;
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }

  hasLunarEmblem(st: CoachState): boolean {
    // Emblem only counts toward Eclipse when worn by a unit on the board (not bench).
    return activeUnits().some((u) => {
      return (!eclipseStrategy.onBoard(st, u.id))
        ? false
        : worn(st, u.id).some((e) => e.kind === "item" && e.id === "lunar");
    });
  }

  /** True when Lunar Emblem is already crafted (any unit gear or loot) — do not HOLD/craft another. */
  ownsLunarEmblem(st: CoachState): boolean {

    const _cb0 = activeUnits().some((u) => worn(st, u.id).some((e) => e.kind === "item" && e.id === "lunar"));

    return (_cb0)
      ? true
      : sanitizeLoot(st.loot).some((e) => e && e.kind === "item" && e.id === "lunar");
  }

  emblemBonus(st: CoachState): TraitBonus {
    const extra: TraitBonus = {};
    activeUnits().forEach((u) => {
      if (!eclipseStrategy.onBoard(st, u.id))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id] || !ITEM[e.id].trait)
          return;

        const trait = ITEM[e.id].trait;
        // Emblem on a unit that already has the trait does not add another stack.
        if (u
          .traits
          .indexOf(trait) >= 0)
          return;

        extra[trait] = (extra[trait] || 0) + 1;
      });
    });
    return extra;
  }

  layoutMap(selected: PlacedUnit[]): PosMap {
    const ids: Record<string, boolean> = {};
    (selected || []).forEach((p) => { ids[p.id] = true; });
    // Both Lunars: Aphelios beside Kayle, Alune on the other Kayle-touch hex (POS_DBL).
    return (ids.aphelios && ids.alune)
      ? eclipseStrategy.POS_DBL
      : (ids.alune && !ids.aphelios)
      ? Object.assign({}, eclipseStrategy.POS_STD, {
        alune: eclipseStrategy
          .POS_STD
          .aphelios,
      })
      : eclipseStrategy.POS_STD;
  }

  /** At most `cap` units: higher ★ first, then the Eclipse board order. */
  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || eclipseStrategy.ECLIPSE_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id]);
  }

  /**
   * True when owned pieces can turn Eclipse on without benching Kayle/Varus/Sejuani/Leona:
   * 3 Lunar needs cap ≥ 7 (core 4 + Diana/Aphelios/Alune); 2 Lunar + emblem needs cap ≥ 6.
   */
  canFieldEclipse(st: CoachState, owned: string[], worn: boolean, haveSpatTear: boolean): boolean {
    const n = eclipseStrategy.lunarCount(owned);
    const cap = boardCap(st);
    return (n >= 3)
      ? cap >= 7
      : (n >= 2 && (worn || haveSpatTear))
      ? cap >= 6
      : false;
  }

  /** Board inclusion order for the current state (pivot / hunt / activate Eclipse). */
  boardPrefer(st: CoachState): string[] {
    const ecl = eclOf(st);
    if (ecl === false)
      return eclipseStrategy.PIVOT_PRIO;

    const owned = ownedIds(st.stars);
    const worn = eclipseStrategy.hasLunarEmblem(st);
    const haveSpatTear = (st
      .comps
      .spatula || 0) >= 1 && (st
      .comps
      .tear || 0) >= 1;

    return (eclipseStrategy.canFieldEclipse(st, owned, worn, haveSpatTear))
      ? eclipseStrategy.ECLIPSE_ACTIVATE_PRIO
      : eclipseStrategy.ECLIPSE_PRIO;
  }

  /** Solar 3 + Lunar 3 among currently placed units (worn Lunar Emblem counts). */
  eclipseActiveOnBoard(st: CoachState): boolean {
    const ids = (st.placed || []).map((p) => p.id);
    const solar = eclipseStrategy
      .traitIds("Solar")
      .filter((id) => ids.indexOf(id) >= 0)
      .length;
    let lunar = eclipseStrategy
      .traitIds("Lunar")
      .filter((id) => ids.indexOf(id) >= 0)
      .length;
    const extra = eclipseStrategy.emblemBonus(st);
    lunar += extra.Lunar || 0;
    return solar >= 3 && lunar >= 3;
  }

  /** PLAY entries when pieces are ready but Eclipse is not yet fielded. */
  eclipseActivateReason(st: CoachState, ecl: EclipsePlan, owned: string[], worn: boolean, haveSpatTear: boolean, nLunar: number): PlayEntry[] | null {
    return (ecl !== true)
      ? null
      : (!eclipseStrategy.canFieldEclipse(st, owned, worn, haveSpatTear))
      ? null
      : (eclipseStrategy.eclipseActiveOnBoard(st))
      ? null
      : (nLunar >= 3)
      ? [{ unit: "aphelios", reason: "activates Eclipse" }, { unit: "alune", reason: "activates Eclipse" }]
      : (haveSpatTear && !worn)
      ? [{ unit: "aphelios", reason: "with Lunar Emblem, activates Eclipse" }]
      : (worn)
      ? [{ unit: "aphelios", reason: "Lunar Emblem activates Eclipse" }]
      : null;
  }

  /** Unit ids the current board plan keeps in play (not benched for a higher-prio / higher-★ unit). */
  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st)
      return out;

    const prefer = eclipseStrategy.boardPrefer(st);
    const pool = ownedPlacedPool(st, st.placed || []);
    eclipseStrategy
      .selectForBoard(pool, boardCap(st), prefer)
      .forEach((p) => { out[p.id] = true; });
    return out;
  }

  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = eclipseStrategy.suggestedBoardIds(st);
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
    const prefer = st
      ? eclipseStrategy.boardPrefer(st)
      : eclipseStrategy.ECLIPSE_PRIO;
    const selected = st
      ? eclipseStrategy.selectForBoard(pool, boardCap(st), prefer)
      : pool;
    const layout = eclipseStrategy.layoutMap(selected);
    const out: PlacedUnit[] = [];
    const used: Record<string, boolean> = {};
    const placeAt = function(p: PlacedUnit, pos: PosCoord | null | undefined): boolean {
      if (!pos || used[`${pos[0]  },${  pos[1]}`])
        return false;

      used[`${pos[0]  },${  pos[1]}`] = true;
      out.push(Object.assign({}, p, { pos: [pos[0], pos[1]] }));
      return true;
    }
    const hasKayle = selected.some((p) => p.id === "kayle");
    // Frontliners: pack adjacent on row 0 via colsCentered (no POS_FRONT holes between tanks).
    // Left-to-right order follows POS_FRONT; with Kayle, backline Kayle-corner ideals stay on layoutMap.
    const frontSelected = selected.filter((p) => eclipseStrategy
      .FRONT
      .indexOf(p.id) >= 0);
    frontSelected.sort((a, b) => {
      const ca = (eclipseStrategy.POS_FRONT[a.id] && eclipseStrategy.POS_FRONT[a.id][1]) || 3;
      const cb = (eclipseStrategy.POS_FRONT[b.id] && eclipseStrategy.POS_FRONT[b.id][1]) || 3;
      return ca - cb;
    });
    const frontCols = colsCentered(frontSelected.length);
    const frontColById: Record<string, number> = {};
    frontSelected.forEach((p, i) => { frontColById[p.id] = frontCols[i]; });
    // Without Kayle, Varus's row-2 seat is pointless — pack carries/Lunars on the back row instead.
    const backColById: Record<string, number> = {};

    if (!hasKayle) {
      const backSelected = selected.filter((p) => eclipseStrategy
        .CARRY_IDS
        .indexOf(p.id) >= 0 || eclipseStrategy
        .BACK_LUNAR
        .indexOf(p.id) >= 0);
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

      if (eclipseStrategy
        .FRONT
        .indexOf(p.id) >= 0 && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]]))
          return;
      }

      if (backColById[p.id] !== undefined) {
        if (placeAt(p, [3, backColById[p.id]]))
          return;
      }

      if (ideal && placeAt(p, ideal))
        return;

      let row = eclipseStrategy
        .FRONT
        .indexOf(p.id) >= 0
        ? 0
        : eclipseStrategy
          .CARRY_IDS
          .indexOf(p.id) >= 0 || eclipseStrategy
          .BACK_LUNAR
          .indexOf(p.id) >= 0
          ? 3
          : 2;
      if (ideal)
        row = ideal[0];

      // Frontliners never leave row 0; carries / Lunar backliners never sit on the front row.
      if (eclipseStrategy
        .FRONT
        .indexOf(p.id) >= 0)
        row = 0;

      if (eclipseStrategy
        .CARRY_IDS
        .indexOf(p.id) >= 0 || eclipseStrategy
        .BACK_LUNAR
        .indexOf(p.id) >= 0) {
        if (row === 0)
          row = 3;
      }

      let empty = firstEmpty(out, ideal || [row, 3]);

      if (empty) {

        if (eclipseStrategy
          .FRONT
          .indexOf(p.id) >= 0 && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        if ((eclipseStrategy
          .CARRY_IDS
          .indexOf(p.id) >= 0 || eclipseStrategy
          .BACK_LUNAR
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
    // Hex notes follow suggestPositions (row pack/center from POS_STD; Kayle beside Lunar).
    const idealById: Record<string, PlacedUnit | undefined> = {};
    const ideals: PlacedUnit[] = [];

    if (typeof st === "object" && st) {
      eclipseStrategy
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

    // Empty board slots: tell the player which owned unit to ADD (and where).
    // selectForBoard already picked up to boardCap from the owned pool; missing ideals are the fills.
    ideals.forEach((want) => {
      if (byId[want.id] || !want.pos)
        return;

      notes.push(`ADD ${  UNIT[want.id].name  } to row ${  want.pos[0] + 1  }, column ${  want.pos[1] + 1}`);
    });
    eclipseStrategy
      .CARRY_IDS
      .concat(eclipseStrategy.BACK_LUNAR)
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] === 0) {
        notes.push(`MOVE ${  UNIT[id].name  } to the back row`);
        bad[id] = true;
      }

    });
    eclipseStrategy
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
    // Eclipse: Kayle should sit next to a Lunar (usually Aphelios). Do not corner-isolate her.
    const kayle = byId.kayle;

    if (kayle && idealById.kayle && !bad.kayle && (st
      ? eclOf(st as CoachState)
      : null) !== false) {
      const lunarNear = eclipseStrategy
        .traitIds("Lunar")
        .some((lid) => {
        const lp = byId[lid];
        return lp && areAdj(kayle.pos, lp.pos);
      });

      const hasLunarUnit = eclipseStrategy
        .traitIds("Lunar")
        .some((lid) => byId[lid]);

      if (!lunarNear && hasLunarUnit) {
        const wantKayle = idealById.kayle;
        const idealNear = wantKayle && eclipseStrategy
          .traitIds("Lunar")
          .some((lid) => {
          const iw = idealById[lid];
          return iw && areAdj(wantKayle.pos, iw.pos);
        });

        if (idealNear) {
          notes.push("MOVE Kayle next to Aphelios or Alune for Lunar attack speed");
          bad.kayle = true;
        }

      }

    }

    return { notes: notes, bad: bad };
  }

  bestHolder(compId: string, st: CoachState, eclipse: EclipsePlan, slots: SlotMap | null | undefined): string | null {
    const holdsComp = function(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    // Keep a parked leftover where it is, unless the bench still has a spare to place elsewhere.
    const keepParked = (st.comps[compId] || 0) <= 0;
    const open = function(uid: string): boolean {
      return (!(st.stars[uid] > 0))
        ? false
        : (!eclipseStrategy.onSuggestedBoard(st, uid))
        ? false
        : (holdsTg(st, uid))
        ? false
        : (holdsComp(uid))
        ? false
        : (slots)
        ? (slots[uid] || 0) > 0
        : freeSlots(st, uid) > 0;
    }

    if (compId === "spatula") {
      const spat = eclipse === false
        ? "xayah"
        : "varus";
      const prioSpat = eclipse === false
        ? eclipseStrategy.PIVOT_PRIO
        : eclipseStrategy.ECLIPSE_PRIO;
      // Keep an already-parked Spatula on a valid emblem holder (avoids PLACE→MOVE bounce).
      const spatParkOk = function(id: string): boolean {
        return holdsComp(id) && (st.stars[id] || 0) > 0 && eclipseStrategy.onSuggestedBoard(st, id) && !holdsTg(st, id)
          && eclipseStrategy.canHoldEmblemTrait(id, ITEM.lunar);
      }
      if (keepParked && spatParkOk(spat))
        return spat;

      if (keepParked) {
        const parkedSpat = prioSpat.filter(spatParkOk)[0];
        if (parkedSpat)
          return parkedSpat;
      }

      if (open(spat))
        return spat;

      // Emblem wants a non-Lunar holder; prefer a board tank when Varus is benched.

      if (eclipse !== false) {
        const tankish = ["sejuani", "leona", "shen", "amumu"];
        const nonLunar = prioSpat.filter((id) => open(id) && eclipseStrategy.canHoldEmblemTrait(id, ITEM.lunar));
        const tank = nonLunar.filter((id) => tankish.indexOf(id) >= 0)[0];
        if (tank)
          return tank;

        if (nonLunar[0])
          return nonLunar[0];
      }

      return prioSpat.filter(open)[0] || null;
    }

    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    const matches: RankMatch[] = [];
    prio.forEach((uid) => {
      const ranked = UNIT[uid].ranked;
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it)
          continue;

        if (it.emblem)
          continue;

 // Lunar Emblem path is spatula-only above; never park for other emblems
        if (it.a !== compId && it.b !== compId)
          continue;

        const _cb1 = worn(st, uid).some((e) => e.kind === "item" && e.id === it.id);
        if (_cb1)
          continue;

        matches.push({ uid: uid, owned: (st.stars[uid] || 0) > 0, rank: j });
        break;
      }
    });
    matches.sort((a, b) => a.rank - b.rank);
    // Already parked on a ranked holder — keep it (do not bounce PLACE→MOVE to another unit).

    if (keepParked) {
      const parked = matches.filter((m) => m.owned && holdsComp(m.uid) && eclipseStrategy.onSuggestedBoard(st, m.uid) && !holdsTg(st, m.uid))[0];
      if (parked)
        return parked.uid;
    }

    if (!matches.length) {
      const carryish: Record<string, number> = { sword: 1, bow: 1, rod: 1, gloves: 1, tear: 1 };
      const prefer = carryish[compId]
        ? eclipseStrategy.CARRY_IDS
        : eclipseStrategy.TANK_IDS;

      if (keepParked) {
        const parkedRole = prefer.filter((id) => prio.indexOf(id) >= 0 && (st.stars[id] || 0) > 0 && eclipseStrategy.onSuggestedBoard(st, id)
            && !holdsTg(st, id) && holdsComp(id))[0];
        if (parkedRole)
          return parkedRole;
      }

      return prefer.filter((id) => prio.indexOf(id) >= 0 && (st.stars[id] || 0) > 0 && open(id))[0]
        || prio.filter(open)[0]
        || null;
    }

    const ownedOpen = matches.filter((m) => m.owned && open(m.uid))[0];
    if (ownedOpen)
      return ownedOpen.uid;

    const anyOpen = matches.filter((m) => open(m.uid))[0];
    return (anyOpen)
      ? anyOpen.uid
      : prio.filter(open)[0] || null;
  }

  itemRank(uid: string, iid: string): number {
    return itemEquipRank(uid, iid);
  }

  /** Completed item to remove for an upgrade onto a full unit; null if no clear upgrade (incl. already top 3). */
  upgradeOff(st: CoachState, uid: string, incomingId: string | null | undefined): string | null {
    if (!incomingId || !ITEM[incomingId] || incomingId === "tg" || holdsTg(st, uid))
      return null;

    const held = worn(st, uid).filter((e) => e.kind === "item");
    if (held.length < 3)
      return null;

    // Artifact credit + worn top BiS already fills the plan — do not shove more gear on.
    if (remainingBisNeed(st, uid, 3).length === 0)
      return null;

    const inRank = eclipseStrategy.itemRank(uid, incomingId);
    if (inRank >= ITEM_RANK_NONE)
      return null;

    let worst = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId)
        return null;

      const r = eclipseStrategy.itemRank(uid, iid);

      if (r > worstRank) {
        worstRank = r;
        worst = iid;
      }

    }
    return (!worst || inRank >= worstRank)
      ? null
      : worst;
  }

  /** Emblem on a unit that already has ITEM[id].trait does not stack — never recommend that dest. */
  canHoldEmblemTrait(uid: string, it: ItemDef | null | undefined): boolean {
    return (!it || !it.emblem || !it.trait)
      ? true
      : UNIT[uid] && UNIT[uid]
        .traits
        .indexOf(it.trait) < 0;
  }

  /**
   * Prefer Varus for Lunar Emblem (adjacent AS), then tanks, then other non-trait holders.
   * When relocating off a unit, only suggest a strictly better-ranked holder — never Sejuani over Varus.
   */
  emblemHolderDest(it: ItemDef, fromId: string | null, st: CoachState, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    const holders = it.trait === "Lunar"
      ? eclipseStrategy.LUNAR_EMBLEM_PRIO
      : ["sejuani", "leona", "shen", "amumu"];
    const fallback = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ECLIPSE_PRIO;
    const ok = function(id: string): boolean {
      if (id === fromId || !(st.stars[id] > 0) || !eclipseStrategy.onSuggestedBoard(st, id) || claimed[id])
        return false;

      if (!eclipseStrategy.canHoldEmblemTrait(id, it))
        return false;

      if (holdsTg(st, id))
        return false;

      const _cb2 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      return (_cb2)
        ? false
        : freeSlots(st, id) > 0;
    }
    const fromRank = fromId
      ? holders.indexOf(fromId)
      : -1;
    // Placement: first eligible. Relocation: only a strictly better rank than fromId.
    const ranked = holders.filter((id) => {
      return (!ok(id))
        ? false
        : (fromId == null || fromRank < 0)
        ? true
        : holders.indexOf(id) < fromRank;
    });
    return (ranked[0])
      ? ranked[0]
      : (fromId == null || fromRank < 0)
      ? fallback.filter(ok)[0] || null
      : null;
  }

  /** Where a removed item should go: another unit with free slots, else null (bench). */
  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    const dest = eclipseStrategy.itemDest(it, fromId, st, eclipse, claimed);
    if (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest))
      return dest;

    if (it.emblem)
      return null;

    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    for (let i = 0; i < prio.length; i++) {
      const id = prio[i];
      if (id === fromId)
        continue;

      if (claimed[id])
        continue;

      if (!(st.stars[id] > 0))
        continue;

      if (!eclipseStrategy.onSuggestedBoard(st, id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (!eclipseStrategy.canHoldEmblemTrait(id, it))
        continue;

      if (it.id === "tg"
        ? freeSlots(st, id) >= 3
        : freeSlots(st, id) > 0)
        return id;
    }
    return null;
  }

  swapOffClause(st: CoachState, uid: string, offId: string, eclipse: EclipsePlan): string {
    const it = ITEM[offId];
    const name = it
      ? it.name
      : offId;
    const dest = eclipseStrategy.relocateDest(st, it, uid, eclipse, {});
    return (dest)
      ? `SWAP ${  name  } off ${  UNIT[uid].name  } onto ${  UNIT[dest].name}`
      : `SWAP ${  name  } off ${  UNIT[uid].name  } to the bench`;
  }

  itemDest(it: ItemDef, fromId: string | null, st: CoachState, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (it && it.emblem && it.trait)
      return eclipseStrategy.emblemHolderDest(it, fromId, st, eclipse, claimed);

    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    // Carry-role → Kayle / Varus / Xayah first. Tank-role → Sejuani first, then other tanks.
    // Ranked matches on Aphelios / Alune / Diana must not beat the real holders.
    // TG stays on true carries only (empty Kayle/Varus/Xayah) — never overflow onto Lunar bodies.
    const want = it.id === "tg"
      ? eclipseStrategy.CARRY_IDS
      : it.role === "SPECIAL"
        ? eclipseStrategy
          .ITEM_PRIO
          .concat(eclipseStrategy.PIVOT_PRIO)
        : it.role === "TANK"
          ? eclipseStrategy.TANK_IDS
          : eclipseStrategy.CARRY_IDS;
    // When primary carries are full, park completed carry loot on Lunar backliners (Aphelios /
    // Alune) — not tanks (that reintroduced BT/TG PLACE↔REMOVE bounce on Sejuani/Leona).
    const overflow = it.role === "CARRY" && it.id !== "tg"
      ? eclipseStrategy.BACK_LUNAR
      : [];
    const ok = function(id: string, allowOverflow: boolean): boolean {
      if (id === fromId || !(st.stars[id] > 0) || !eclipseStrategy.onSuggestedBoard(st, id) || claimed[id])
        return false;

      if (want.indexOf(id) < 0 && !(allowOverflow && overflow.indexOf(id) >= 0))
        return false;

      if (holdsTg(st, id))
        return false;

      if (it.id === "tg")
        return freeSlots(st, id) >= 3;

      const _cb3 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      return (_cb3)
        ? false
        : freeSlots(st, id) > 0;
    }
    const ranked = prio.filter((id) => ok(id, false) && UNIT[id]
      .ranked
      .indexOf(it.id) >= 0)[0];
    if (ranked)
      return ranked;

    const primary = prio.filter((id) => ok(id, false))[0];
    if (primary)
      return primary;

    // Lunar overflow: Alune for ranked Shojin/Void before a generic Aphelios park.
    // Stability — never Alune↔Aphelios ping-pong: relocating off a BACK_LUNAR body only goes to a
    // strictly better holder (better ranked match, or earlier park slot when neither is ranked).
    const rankedOverflow = overflow.filter((id) => ok(id, true) && UNIT[id]
      .ranked
      .indexOf(it.id) >= 0)[0];

    if (rankedOverflow) {
      if (fromId == null || overflow.indexOf(fromId) < 0)
        return rankedOverflow;

      if (eclipseStrategy.itemRank(rankedOverflow, it.id) < eclipseStrategy.itemRank(fromId, it.id)) {
        return rankedOverflow;
      }

    }

    if (fromId && overflow.indexOf(fromId) >= 0) {
      // Already parked on a Lunar backliner. Keep ranked items (e.g. Void on Alune).
      if (eclipseStrategy.itemRank(fromId, it.id) < ITEM_RANK_NONE)
        return null;

      // Unranked park: allow a one-way climb toward Aphelios (earlier in BACK_LUNAR), never reverse.
      const park = "aphelios";
      return (overflow.indexOf(fromId) > overflow.indexOf(park) && ok(park, true))
        ? park
        : null;
    }

    return overflow.filter((id) => id === "aphelios" && ok(id, true))[0] || null;
  }

  /** One short clause (~5–12 words) explaining a mutating ACTION. */
  primaryTankId(st: CoachState, eclipse: EclipsePlan): string {
    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    return prio.filter((id) => eclipseStrategy
      .TANK_IDS
      .indexOf(id) >= 0 && (st.stars[id] || 0) > 0 && eclipseStrategy.onSuggestedBoard(st, id))[0] || null;
  }

  carriesFull(st: CoachState, eclipse: EclipsePlan): boolean {
    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    const carries = prio.filter((id) => eclipseStrategy
      .CARRY_IDS
      .indexOf(id) >= 0 && (st.stars[id] || 0) > 0 && eclipseStrategy.onSuggestedBoard(st, id));
    return (!carries.length)
      ? false
      : carries.every((id) => freeSlots(st, id) <= 0 || holdsTg(st, id));
  }

  rankedWhy(uid: string, iid: string): string {
    const r = eclipseStrategy.itemRank(uid, iid);
    return (r >= ITEM_RANK_NONE || !UNIT[uid])
      ? ""
      : (r === 0)
      ? `BiS for ${  UNIT[uid].name}`
      : `${UNIT[uid].name  } #${  r + 1}`;
  }

  placeItemWhy(it: ItemDef, dest: string | null, st: CoachState, eclipse: EclipsePlan): string {
    if (!it || !dest || !UNIT[dest])
      return "";

    const ranked = eclipseStrategy.rankedWhy(dest, it.id);
    if (ranked)
      return ranked;

    if (it.emblem)
      return "emblem holder";

    if (it.id === "tg")
      return "empty carry for TG";

    if (it.role === "SPECIAL")
      return "+1 board slot";

    const fullCarries = eclipseStrategy.carriesFull(st, eclipse);

    if (it.role === "TANK" && eclipseStrategy
      .TANK_IDS
      .indexOf(dest) >= 0) {
      const pt = eclipseStrategy.primaryTankId(st, eclipse);

      return (pt === dest)
        ? fullCarries
          ? "primary tank; carries full"
          : "primary tank"
        : fullCarries
        ? "free tank slot; carries full"
        : "free tank slot";
    }

    // Carry item parked on a tank when carries have no room.

    return (it.role === "CARRY" && eclipseStrategy
      .TANK_IDS
      .indexOf(dest) >= 0)
      ? fullCarries
        ? "free tank slot; carries full"
        : "free tank slot"
      : (it.role === "CARRY" && eclipseStrategy
      .CARRY_IDS
      .indexOf(dest) >= 0)
      ? "free carry slot"
      : (it.role === "TANK" && eclipseStrategy
        .CARRY_IDS
        .indexOf(dest) >= 0)
      ? "free carry slot"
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

      const _cb4 = worn(st, unitId).some((e) => e.kind === "item" && e.id === it.id);
      if (_cb4)
        continue;

      const label = it.short || it.name;
      return (i === 0)
        ? `for BiS ${  label}`
        : `for ${  label}`;
    }
    return "park until pair";
  }

  moveItemWhy(it: ItemDef, fromId: string, destId: string | null, st: CoachState, eclipse: EclipsePlan): string {
    if (!it)
      return "";

    if (!destId) {
      return (it.id === "lunar")
        ? "holder full at 3★"
        : "wrong holder";
    }

    const ranked = eclipseStrategy.rankedWhy(destId, it.id);
    if (ranked)
      return ranked;

    if (it.emblem)
      return "better emblem holder";

    if (it.id === "tg")
      return "TG wants empty carry";

    const pt = eclipseStrategy.primaryTankId(st, eclipse);
    return (it.role === "TANK" && destId === pt)
      ? `${UNIT[destId].name  } is primary tank`
      : (it.role === "TANK" && eclipseStrategy
      .CARRY_IDS
      .indexOf(fromId) >= 0)
      ? "tank item off carry"
      : (it.role === "CARRY" && eclipseStrategy
      .TANK_IDS
      .indexOf(fromId) >= 0)
      ? "carry item off tank"
      : (it.role === "TANK" && eclipseStrategy
        .TANK_IDS
        .indexOf(destId) >= 0)
      ? `${UNIT[destId].name  } is primary tank`
      : "better holder";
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

      if (n.indexOf("+1 board slot") === 0) {
        return n.indexOf("at cap") >= 0
          ? "+1 board slot (at cap)"
          : "+1 board slot";
      }

      if (n.indexOf("Enables Lunar") === 0)
        return "enables Lunar 3 / Eclipse";

      if (n.length <= GOLD_ROLL_FLOOR)
        return n;
    }

    if (item && unitId) {
      const r = eclipseStrategy.rankedWhy(unitId, item.id);
      if (r)
        return r;

      if (item.role === "SPECIAL")
        return "+1 board slot";
    }

    return "";
  }

  noteWhy(raw: CoachNote | null | undefined): string {
    return raw && typeof raw === "object" && raw.why
      ? String(raw.why).trim()
      : "";
  }

  carryWithSpace(st: CoachState, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap, needEmpty: boolean): string | null {
    claimed = claimed || {};
    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    return prio.filter((id) => {
      return (id === fromId)
        ? false
        : (eclipseStrategy
        .CARRY_IDS
        .indexOf(id) < 0)
        ? false
        : (!(st.stars[id] > 0))
        ? false
        : (!eclipseStrategy.onSuggestedBoard(st, id))
        ? false
        : (claimed[id])
        ? false
        : (holdsTg(st, id))
        ? false
        : needEmpty
        ? freeSlots(st, id) >= 3
        : freeSlots(st, id) > 0;
    })[0] || null;
  }

  itemNotes(st: CoachState): CoachNote[] {
    const notes: CoachNote[] = [];
    const eclipse = eclOf(st);
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    const late = stageGe(stage, "4-1") || num(st.players || "8", 8) <= 4;
    const claimed: ClaimMap = {};
    const claim = function(id: string | null | undefined, asTg?: boolean): void {
      if (!id)
        return;

      claimed[id] = true;
      if (asTg)
        claimed[id] = "tg";
    }
    const tankItemCount = function(id: string): number {
      return worn(st, id)
        .filter((e) => e.kind === "item" && ITEM[e.id] && ITEM[e.id].role === "TANK")
        .length;
    }
    const nameList = function(names: string[]): string {
      return (names.length <= 1)
        ? names[0] || ""
        : (names.length === 2)
        ? `${names[0]  } and ${  names[1]}`
        : `${names
          .slice(0, -1)
          .join(", ")  }, and ${  names[names.length - 1]}`;
    }
    const moveOnto = function(it: ItemDef, fromId: string, fromName: string, dest: string | null): void {
      const why = eclipseStrategy.moveItemWhy(it, fromId, dest, st, eclipse);

      if (!dest) {
        // Randomize mode owns "bench for a turn" — don't also MOVE-off to the bench.
        if (st.randomize && it && !eclipseStrategy.isItemUseful(it.id, fromId, st, eclipse))
          return;

        notes.push({
          text: `MOVE ${  it.name  } off ${  fromName  } to the bench`,
          why: why,
          move: { kind: "item", from: fromId, to: null, item: it.id }
        });
        return;
      }

      const off = eclipseStrategy.upgradeOff(st, dest, it.id);

      if (freeSlots(st, dest) <= 0 || holdsTg(st, dest)) {
        if (!off)
          return;

        const offIt = ITEM[off];
        const offHome = eclipseStrategy.relocateDest(st, offIt, dest, eclipse, claimed);
        // Prefer one plan per displaced item: equip elsewhere, else RANDOMIZE (not SWAP-to-bench).

        if (!offHome && st.randomize && offIt && !eclipseStrategy.isItemUseful(off, dest, st, eclipse)) {
          // Dest is full with nowhere for the displaced item — advice only.
          notes.push({
            text: `MOVE ${  it.name  } off ${  fromName  } onto ${  UNIT[dest].name}`,
            why: why
          });
        } else {
          notes.push({
            text: `${eclipseStrategy.swapOffClause(st, dest, off, eclipse)  }. MOVE ${  it.name  } off ${  fromName  } onto ${  UNIT[dest].name}`,
            why: why,
            move: {
              kind: "steps",
              steps: [
                { kind: "item", from: dest, to: offHome || null, item: off },
                { kind: "item", from: fromId, to: dest, item: it.id }
              ]
            }
          });
        }

        claim(dest, false);
        return;
      }

      notes.push({
        text: `MOVE ${  it.name  } off ${  fromName  } onto ${  UNIT[dest].name}`,
        why: why,
        move: { kind: "item", from: fromId, to: dest, item: it.id }
      });
      claim(dest, it.id === "tg");
    }
    // Thief's Gloves first — destination must be empty and cannot take any other item.
    activeUnits().forEach((u) => {
      const held = worn(st, u.id);
      const hasTg = held.some((e) => e.kind === "item" && e.id === "tg");
      if (!hasTg)
        return;

      held
        .filter((e) => e.kind === "item" && e.id !== "tg")
        .forEach((e) => {
        const it = ITEM[e.id];
        if (!it)
          return;

        moveOnto(it, u.id, u.name, eclipseStrategy.itemDest(it, u.id, st, eclipse, claimed));
      });

      if (eclipseStrategy
        .TANK_IDS
        .indexOf(u.id) >= 0 && late) {
        const tgDest = eclipseStrategy.carryWithSpace(st, u.id, eclipse, claimed, true);

        if (tgDest) {
          notes.push({
            text: `MOVE Thief's Gloves off ${  u.name  } onto ${  UNIT[tgDest].name}`,
            why: eclipseStrategy.moveItemWhy(ITEM.tg, u.id, tgDest, st, eclipse),
            move: { kind: "item", from: u.id, to: tgDest, item: "tg" }
          });
          claim(tgDest, true);
        }

        // No empty carry: leave TG parked. Bench↔PLACE ping-pong (relocateDest falls back to
        // this same tank) is worse than keeping an imperfect holder.
      }

    });
    activeUnits().forEach((u) => {
      const held = worn(st, u.id);
      const stars = st.stars[u.id] || 0;
      if (!held.length)
        return;

      if (holdsTg(st, u.id))
        return;

      const completed = held
        .filter((e) => e.kind === "item")
        .map((e) => ITEM[e.id])
        .filter(Boolean);
      const counts: Record<string, number> = {};
      completed.forEach((it) => {
        counts[it.id] = (counts[it.id] || 0) + 1;
        if (it.emblem || it.id === "tg")
          return;

        // Carry items off tanks and Lunar bodies (Diana / Aphelios / Alune) onto Kayle → Varus
        // (or Alune for ranked Shojin). No better holder → leave parked; never strip to a silent bench.

        if ((eclipseStrategy
          .TANK_IDS
          .indexOf(u.id) >= 0 || eclipseStrategy
          .LUNAR_BODIES
          .indexOf(u.id) >= 0) && it.role === "CARRY") {
          const carryHome = eclipseStrategy.itemDest(it, u.id, st, eclipse, claimed);
          if (carryHome)
            moveOnto(it, u.id, u.name, carryHome);
          // No better carry (Kayle full / already has the item, Alune not on board): leave parked
          // so PLACE does not leave Deathcap/Shojin stranded with no destination.
        }

        if (eclipseStrategy
          .CARRY_IDS
          .indexOf(u.id) >= 0 && it.role === "TANK") {
          const tankHome = eclipseStrategy.itemDest(it, u.id, st, eclipse, claimed);
          // Only MOVE onto a real tank; do not bench when every tank is full (PLACE would
          // park the same item back via relocateDest's any-slot fallback).
          if (tankHome)
            moveOnto(it, u.id, u.name, tankHome);
        }

      });
      Object
        .keys(counts)
        .forEach((iid) => {
        const extra = counts[iid] - 1;
        if (extra < 1)
          return;

        const it = ITEM[iid];
        const name = it
          ? it.name
          : iid;
        const placedOn: string[] = [];
        let bench = 0;
        for (let n = 0; n < extra; n++) {
          const dest = it
            ? eclipseStrategy.relocateDest(st, it, u.id, eclipse, claimed)
            : null;

          if (dest) {
            placedOn.push(UNIT[dest].name);
            claim(dest, false);
          }
            else
              bench += 1;

        }
        const grouped: Record<string, number> = {};
        placedOn.forEach((nm) => { grouped[nm] = (grouped[nm] || 0) + 1; });
        Object
          .keys(grouped)
          .forEach((nm) => {
          const n = grouped[nm];
          let destId: string | null = null;
          activeUnits().forEach((uu) => {
            if (uu.name === nm)
              destId = uu.id;
          });
          notes.push({
            text: `REMOVE ${  n  } ${  name  } from ${  u.name  } and place ${  n === 1
              ? "it"
              : "them"  } on ${  nm}`,
            why: destId && it
              ? eclipseStrategy.rankedWhy(destId, it.id) || "duplicate"
              : "duplicate",
            move: destId && it
              ? { kind: "extras", from: u.id, to: destId, item: it.id, count: n }
              : null
          });
        });

        if (bench) {
          notes.push({
            text: `REMOVE ${  bench  } ${  name  } from ${  u.name  } and put ${  bench === 1
              ? "it"
              : "them"  } on the bench`,
            why: "duplicate",
            move: it
              ? { kind: "extras", from: u.id, to: null, item: it.id, count: bench }
              : null
          });
        }

      });
      // Lunar Emblem: upgrade toward Varus (adjacent AS). Never strip Varus for a tank "better holder".

      const _cb5 = completed.some((it) => it.id === "lunar");

      if (_cb5) {
        const lunarDest = eclipseStrategy.relocateDest(st, ITEM.lunar, u.id, eclipse, claimed);

        if (lunarDest && lunarDest !== u.id && claimed[lunarDest] !== "tg") {
          moveOnto(ITEM.lunar, u.id, u.name, lunarDest);
        } else if (stars >= 3 && held.length >= 3 && u.id !== "varus") {
          // Free a 3★ slot on a non-preferred holder when nowhere better exists.
          moveOnto(ITEM.lunar, u.id, u.name, null);
        }

      }

    });

    if ((st
      .stars
      .kayle || 0) > 0) {
      // Kayle core must be on Kayle herself — an item on Aphelios does not count.
      // Artifacts consume a top BiS slot (remainingBisNeed), so artifact + 2 of top 3 ⇒ done.
      const missing = remainingBisNeed(st, "kayle", 3).map((id) => ITEM[id].name);

      if (missing.length && (worn(st, "kayle").length > 0 || st
        .stars
        .kayle >= 2)) {
        notes.push(`BUILD ${  nameList(missing)  } for Kayle`);
      }

    }

    if ((st
      .stars
      .sejuani || 0) > 0 && freeSlots(st, "sejuani") > 0 && !holdsTg(st, "sejuani")) {
      const sejN = tankItemCount("sejuani");
      let rival: string | undefined;
      eclipseStrategy
        .TANK_IDS
        .forEach((id) => {
        if (id === "sejuani" || !(st.stars[id] > 0) || holdsTg(st, id))
          return;

        if (tankItemCount(id) > (rival
          ? tankItemCount(rival)
          : sejN))
          rival = id;
      });

      if (rival) {
        notes.push({
          text: `MOVE tank items off ${  UNIT[rival].name  } onto Sejuani`,
          move: { kind: "tank", from: rival, to: "sejuani" }
        });
      }

    }

    // Craft warning: raw components still worn when a completed item can be crafted (esp. ≥4-1).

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

          // Pair with another worn/bench copy into the best ranked (else role-fit) completed item.
          // Do not take the first COMP8 match — e.g. bench sword before rod would label
          // Deathblade instead of Kayle's ranked Gunblade (sword+rod).
          let partner: string | null = null;
          let crafted: ItemDef | null = null;
          let bestScore = CRAFT_SCORE_NONE;
          const consider = function(cid: string, it: ItemDef | null | undefined): void {
            if (!it || it.emblem || it.role === "SPECIAL")
              return;

            const _cb6 = held.some((x) => x.kind === "item" && x.id === it.id);
            if (_cb6)
              return;

            const ranked = UNIT[u.id].ranked || [];
            const rank = ranked.indexOf(it.id);
            const useful = rank >= 0
              || (it.role === "CARRY" && eclipseStrategy
                .CARRY_IDS
                .indexOf(u.id) >= 0)
              || (it.role === "TANK" && eclipseStrategy
                .TANK_IDS
                .indexOf(u.id) >= 0);
            if (!useful)
              return;

            // Ranked crafts beat role-fit-only; among ranked, lower index wins.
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

  lunarCount(owned: string[]): number {
    return eclipseStrategy
      .traitIds("Lunar")
      .filter((id) => owned.indexOf(id) >= 0)
      .length;
  }

  /* true = play Eclipse, false = pivot, null = still looking (before 4-1).
     Eclipse needs 3 Lunar: 3 Lunar units, or 2 Lunar units plus a worn Lunar Emblem (Spatula + Tear).
     Spatula+Tear keep you on the Eclipse *plan*; they do not flip the Eclipse trait on by themselves.
     At/after 4-1 with 2 Lunar and no emblem/spat+tear: stay on plan (hunt Alune via level 8) — pivot only when that path is dead (handled in decide). */
  eclipsePlan(owned: string[], spat: number, tear: number, stage: string, emblemWorn: boolean): EclipsePlan {
    const n = eclipseStrategy.lunarCount(owned);
    const emblem = !!emblemWorn || (spat >= 1 && tear >= 1);
    return (n >= 3 || (n >= 2 && emblem))
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
      : (n >= 2)
      ? true
      : false;
  }

  traitCounts(owned: string[], extra: TraitBonus | null | undefined): TraitCountRow[] {
    extra = extra || {};
    const known: Record<string, boolean> = {};
    const out = eclipseStrategy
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
    // Hidden trait: 3 Solar + 3 Lunar (emblems count). Progress is capped per side so 6/6 means both are active.
    let solarN = 0, lunarN = 0;
    out.forEach((t) => {
      if (t.name === "Solar")
        solarN = t.n;

      if (t.name === "Lunar")
        lunarN = t.n;
    });
    const eclN = Math.min(3, solarN) + Math.min(3, lunarN);
    out.unshift({ name: "Eclipse", n: eclN, need: 6, on: solarN >= 3 && lunarN >= 3 });
    return out;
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
    const worn = eclipseStrategy.hasLunarEmblem(st);
    const haveSpatTear = (st
      .comps
      .spatula || 0) >= 1 && (st
      .comps
      .tear || 0) >= 1;
    const nLunar = eclipseStrategy.lunarCount(owned);
    let ecl = eclipseStrategy.eclipsePlan(owned, st
      .comps
      .spatula, st
      .comps
      .tear, stage, worn);
    // At/after 4-1: 2 Lunar, no worn emblem, no spat+tear, already 8+ without Alune → pivot (path dead).

    const eclPathDead = ecl === true && stageGe(stage, "4-1") && nLunar === 2 && !worn;
    const noAlunePath = !haveSpatTear && level >= 8 && owned.indexOf("alune") < 0;

    if (eclPathDead && noAlunePath) {
      ecl = false;
    }

    const extra = eclipseStrategy.emblemBonus(st);
    // Inventory Spatula+Tear must NOT flip Eclipse trait on — only a worn-on-board emblem counts.
    const traits = eclipseStrategy.traitCounts(owned, extra);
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
        ? "Under 30 HP — spend everything to stabilize"
        : `Under ${hpCut} HP — spend to stabilize`;
    }
    const interestSave = function(amount: number): string | null {
      return (noInterest)
        ? null
        : eclipseStrategy.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    }
    // Structured STRATEGY-panel entries: the GUIDANCE finalizer turns them into the PLAY bullet.
    const play: PlayEntry[] = [];
    const pack = function(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean);
      // Spend-all (lobby) and SAVE are mutually exclusive — prefer spend-all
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
        eclipse: ecl,
        traits: traits
      };

      if (play.length)
        out.play = play.slice();

      return out;
    }
    const reasons: Array<string | null> = [];
    const pushTeemoPivot = function(): void {
      const tip = eclipseStrategy.teemoPivotReason(st, ecl);
      if (tip)
        reasons.push(tip);
    };

    if (ecl === false) {
      reasons.push("PIVOT off Eclipse. Play Kayle, Varus, Leona, Sejuani, Shen, Amumu, and Xayah");
      pushTeemoPivot();

      if (level < 6) {
        const pivotCost = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));
        const pivotLvl = eclipseStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed });

        if (allIn || bleed) {
          reasons.unshift(pivotLvl || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        const pivotReady = stageGe(stage, "3-2") || gold >= (noInterest
          ? pivotCost
          : Math.max(GOLD_INTEREST, pivotCost));

        if (pivotReady && gold >= pivotCost) {
          reasons.unshift(pivotLvl || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        if (pivotReady) {
          reasons.unshift(eclipseStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
          return pack(noInterest
            ? "LEVEL"
            : "HOLD", reasons);
        }

        reasons.unshift(interestSave(gold));
        return pack("HOLD", reasons);
      }

      const missP = eclipseStrategy.star3HuntTarget(st);
      const cutP = noInterest
        ? 0
        : late
          ? GOLD_SAVE_MID
          : GOLD_INTEREST;

      const canRollP = gold > cutP || bleed || allIn;

      if (missP && level >= 6 && canRollP) {
        reasons.unshift(eclipseStrategy.rollUntilLine(eclipseStrategy.star3RollName(st, missP), allIn
          ? 0
          : cutP, gold));
        return pack("ROLL", reasons);
      }

      const canLevelPivot = gold >= goldToBuyXp(xpToReach(level, st.xp, level + 1, !!st.cheapLevels)) || bleed || allIn;

      if (level >= 6 && !missP && level < 8 && canLevelPivot) {
        reasons.unshift(eclipseStrategy.buyXpLine(st, level + 1, { spendAll: allIn || bleed }));
        return pack("LEVEL", reasons);
      }

      if (allIn && gold > 0) {

        if (level < 8) {
          reasons.unshift(eclipseStrategy.buyXpLine(st, level + 1, { spendAll: true }));
          return pack("LEVEL", reasons);
        }

        reasons.unshift("ROLL. Spend all gold");
        return pack("ROLL", reasons);
      }

      if (missP && !allIn) {
        reasons.unshift(`Hold XP until ${  UNIT[missP].name  } is 3-star`);
        reasons.unshift(eclipseStrategy.saveLine(gold, cutP));
      }

      return pack("PIVOT", reasons);
    }

    if (ecl === null) {
      reasons.push("KEEP Diana, Aphelios, and Alune");
      // Spatula+Tear HOLD is only while hunting the emblem — skip once Lunar Emblem is owned.

      if (!eclipseStrategy.ownsLunarEmblem(st)) {
        reasons.push(holdRecipeLine("spatula", "tear", "lunar"));
      }

    }

    // Ready to field Eclipse (full Lunar line or emblem path) — do not bury under KEEP Shen / STAR3 hold.
    const activateTip = eclipseStrategy.eclipseActivateReason(st, ecl, owned, worn, haveSpatTear, nLunar);
    if (activateTip)
      activateTip.forEach((e) => { play.push(e); });

    // Teemo pivot tip right after the main action line path starts — inserted before each pack().
    const withTeemoPivot = function(action: string, list: Array<string | null | undefined>): DecideResult {
      const tip = eclipseStrategy.teemoPivotReason(st, ecl);
      const body = (list || []).slice();

      if (tip) {
        // Place immediately after the primary action line (index 0) so pack() trimming keeps it.
        if (body.length)
          body.splice(1, 0, tip);
        else
          body.push(tip);
      }

      return pack(action, body);
    };

    // At/after 4-1 with 2 Lunar, no emblem, no spat+tear: level to 8 for Alune — do not roll at 7.

    const needAlunePush = ecl === true && stageGe(stage, "4-1") && nLunar === 2 && !worn;

    if (needAlunePush && !haveSpatTear && level < 8) {
      reasons.push("Buy XP to 8 and add Alune for Lunar 3 / Eclipse. Do not roll at 7 with only 2 Lunar");
      const aluneCost = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));

      if (gold >= aluneCost || bleed || allIn) {
        reasons.unshift(eclipseStrategy.buyXpLine(st, 8, { spendAll: allIn || bleed }) || "BUY XP to level 8");
        return withTeemoPivot("LEVEL", reasons);
      }

      // buyXpLine caps SAVE at 50 / skips SAVE when interestDisabled (never SAVE-to-72 for XP cost)
      reasons.unshift(eclipseStrategy.buyXpLine(st, 8) || "BUY XP to level 8");
      return withTeemoPivot("LEVEL", reasons);
    }

    if (level < 6) {
      const to6 = eclipseStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed });
      const cost6 = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));

      if (allIn || bleed) {
        reasons.unshift(to6 || "BUY XP to level 6");
        return withTeemoPivot("LEVEL", reasons);
      }

      const ready6 = stageGe(stage, "3-2") || gold >= (noInterest
        ? cost6
        : Math.max(GOLD_INTEREST, cost6));

      if (ready6 && gold >= cost6) {
        reasons.unshift(to6 || "BUY XP to level 6");
        return withTeemoPivot("LEVEL", reasons);
      }

      if (ready6) {
        reasons.unshift(eclipseStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
        return withTeemoPivot(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return withTeemoPivot("HOLD", reasons);
    }

    const miss = eclipseStrategy.star3HuntTarget(st);

    if (miss) {
      const who = eclipseStrategy.star3RollName(st, miss);
      const stay = (allIn || late)
        ? (level >= 8
          ? null
          : `After ${  who  }, buy XP to level 8`)
        : (level >= 7
          ? `Hold XP until ${  UNIT[miss].name  } is 3-star`
          : "STAY at level 6. Hold XP until 3-stars are done");
      const rollCut = allIn || noInterest
        ? 0
        : late
          ? GOLD_SAVE_MID
          : GOLD_INTEREST;
      // De-emphasize far 2★ targets only when another STAR3 is closer (star3HuntTarget).
      // Default extras=0 must still ROLL — do not HOLD solely because fodder is unset.

      if (gold > rollCut || bleed || allIn) {
        reasons.unshift(stay);
        reasons.unshift(eclipseStrategy.rollUntilLine(who, rollCut, gold));
        return withTeemoPivot("ROLL", reasons);
      }

      reasons.unshift(stay);
      reasons.unshift(noInterest
        ? null
        : eclipseStrategy.saveLine(gold, rollCut || GOLD_INTEREST));
      return withTeemoPivot("HOLD", reasons);
    }

    // All STAR3 are 3★ — level to 8+, allow 9+. Optional caution only when Eclipse is already on at 8 via emblem.

    if (level < 8) {
      const tactBonus = tacticianCount(st);
      const dianaLv = Math.max(6, 7 - tactBonus);
      const lateLv = Math.max(6, 8 - tactBonus);
      const tactNote = tactBonus > 0
        ? ` (+${  tactBonus  } board from Tactician)`
        : "";
      play.push({ unit: "diana", reason: `level ${  dianaLv  }${  tactNote}` });
      play.push({ unit: "aphelios", reason: `level ${  lateLv  }${  tactNote}` });
      play.push({ unit: "amumu", reason: `level ${  lateLv  }${  tactNote}` });
      const nextCost = goldToBuyXp(xpToReach(level, st.xp, level + 1, !!st.cheapLevels));

      if (gold >= nextCost || bleed || allIn) {
        reasons.unshift(eclipseStrategy.buyXpLine(st, level + 1, { spendAll: allIn || bleed }));
        return withTeemoPivot("LEVEL", reasons);
      }

      reasons.unshift(eclipseStrategy.buyXpLine(st, level + 1));
      return withTeemoPivot("LEVEL", reasons);
    }

    const eclOn = traits.some((t) => t.name === "Eclipse" && t.on);

    if (eclOn && level >= 8 && level < 9) {
      reasons.push("Eclipse is already on — don't greed 9 just for Alune");
    }

    if (level >= 9) {

      if (allIn && gold > 0) {
        reasons.unshift("ROLL. Spend all gold");
        return withTeemoPivot("ROLL", reasons);
      }

      reasons.unshift("Play the board");
      return withTeemoPivot("HOLD", reasons);
    }

    if (allIn && gold > 0) {
      reasons.unshift("ROLL. Spend all gold");
      return withTeemoPivot("ROLL", reasons);
    }

    // Level 8 with all 3★ — may buy toward 9 when gold/interest allow; no hard block.
    const to9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

    if (gold >= to9 || bleed) {
      reasons.unshift(eclipseStrategy.buyXpLine(st, 9, { spendAll: bleed || allIn }));
      return withTeemoPivot("LEVEL", reasons);
    }

    if (!noInterest)
      reasons.unshift(eclipseStrategy.saveLine(gold, GOLD_INTEREST));

    return withTeemoPivot("HOLD", reasons);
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
    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    let slots: SlotMap = {};
    activeUnits().forEach((u) => { slots[u.id] = freeSlots(st, u.id); });
    const builds: BuildRow[] = [];
    const owned = ownedIds(st.stars);
    const ownEmblem = eclipseStrategy.ownsLunarEmblem(st);
    // Craft Lunar Emblem only when none is owned yet (board, bench gear, or loot).
    const haveEmblem = !ownEmblem && eclipseStrategy.lunarCount(owned) >= 2 && canMake(pool, "spatula", "tear");
    let reservedEmblem: boolean | string = false;
    // Worn now, or already planned in this suggestBuilds pass — never COMBINE a duplicate onto them.
    const already = function(uid: string, iid: string): boolean {
      const _cb7 = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
      return (_cb7)
        ? true
        : builds.some((b) => b.unit === uid && b.item && b
          .item
          .id === iid);
    }
    const looseCount = function(compId: string): number {
      let wornN = 0;
      activeUnits().forEach((u) => { wornN += wornPool[u.id][compId] || 0; });
      return (pool[compId] || 0) - wornN;
    }
    const looseCan = function(a: string | null | undefined, b: string | null | undefined): boolean {
      return (a === b)
        ? looseCount(a) >= 2
        : looseCount(a) >= 1 && looseCount(b) >= 1;
    }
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

      pool[compId] -= 1;
      return null;
    }
    const give = function(uid: string, item: ItemDef, note: string, benchOnly?: boolean): boolean {
      if (!(st.stars[uid] > 0) || !eclipseStrategy.onSuggestedBoard(st, uid))
        return false;

      if (already(uid, item.id))
        return false;

      // Never craft/place emblems other than the Lunar Emblem plan (handled separately).
      if (item.emblem && item.id !== "lunar")
        return false;

      // Never put carry items on Diana / Aphelios / Alune even if ranked lists show them for display.
      if (item.role === "CARRY" && eclipseStrategy
        .LUNAR_BODIES
        .indexOf(uid) >= 0)
        return false;

      const rec = recipeOf(item, "set18");
      if (!rec)
        return false;

      if (benchOnly
        ? !looseCan(rec.a, rec.b)
        : !canMake(pool, rec.a, rec.b))
        return false;

      // Thief's Gloves must be alone; anything else cannot share a unit with TG.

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
      const srcA = takeOne(rec.a, benchOnly
        ? null
        : uid, benchOnly);
      const srcB = takeOne(rec.b, benchOnly
        ? null
        : uid, benchOnly);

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
      let offId = null;

      if ((slots[uid] || 0) < need) {
        offId = eclipseStrategy.upgradeOff(st, uid, item.id);

        if (!offId) {
          pool = snapPool;
          wornPool = snapWorn;
          slots = snapSlots;
          return false;
        }

        // Frees one worn item slot for the upgrade.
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
    const holdsOpen = function(id: string): boolean {
      return (st.stars[id] || 0) > 0 && eclipseStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0 && !holdsTg(st, id);
    }

    if (haveEmblem) {
      const tankIds = ["sejuani", "leona", "shen", "amumu"];
      const emblemHolder = function(id: string): boolean {
        return holdsOpen(id) && eclipseStrategy.canHoldEmblemTrait(id, ITEM.lunar);
      }
      let dest = emblemHolder("varus")
        ? "varus"
        : prio.find((id) => emblemHolder(id) && tankIds.indexOf(id) >= 0);
      if (!dest)
        dest = prio.find(emblemHolder) || null;

      if (dest)
        give(dest, ITEM.lunar, dest === "varus"
          ? "Enables Lunar 3 / Eclipse — Varus holds it"
          : `Enables Lunar 3 — put it on ${  UNIT[dest].name  } (free slot)`);
      else {
        takeOne("spatula", null);
        takeOne("tear", null);
      }
    } else if (!ownEmblem && eclipse !== false && canMake(pool, "spatula", "tear") && eclipseStrategy.lunarCount(owned) < 2) {
      const emblemPark = eclipseStrategy.onSuggestedBoard(st, "varus")
        ? "varus"
        : eclipseStrategy.bestHolder("spatula", st, eclipse, slots) || "varus";
      takeOne("spatula", emblemPark);
      takeOne("tear", emblemPark);
      reservedEmblem = emblemPark;
    }

    /* Tactician items (+1 board slot). After Lunar Emblem reserve so spatula+tear still wins for Eclipse. */
    const tactHolder = function(): string | null {
      return prio.find((id) => (st.stars[id] || 0) > 0 && eclipseStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0) || null;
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
      const need = remainingBisNeed(st, uid, 3);
      const top = UNIT[uid].ranked[0];

      if (top && ITEM[top] && !ITEM[top].emblem && need.indexOf(top) >= 0) {
        give(uid, ITEM[top], `${UNIT[uid].name  } #1`);
      }

    });
    prio.forEach((uid) => {
      const need = remainingBisNeed(st, uid, 3);
      UNIT[uid]
        .ranked
        .forEach((iid, idx) => {
        if (!ITEM[iid] || ITEM[iid].emblem)
          return;

        // Skip top-3 slots already filled by worn BiS + artifact credit.
        if (idx < 3 && need.indexOf(iid) < 0)
          return;

        give(uid, ITEM[iid], `${UNIT[uid].name  } #${  idx + 1}`);
      });
    });
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (let i = 0; i < prio.length; i++) {
        const uid = prio[i];
        if (!(st.stars[uid] > 0) || (slots[uid] || 0) <= 0)
          continue;

        const need = remainingBisNeed(st, uid, 3);
        for (let j = 0; j < UNIT[uid]
          .ranked
          .length; j++) {
          const rid = UNIT[uid].ranked[j];
          if (!ITEM[rid] || ITEM[rid].emblem)
            continue;

          if (j < 3 && need.indexOf(rid) < 0)
            continue;

          if (give(uid, ITEM[rid], `Leftover for ${  UNIT[uid].name}`)) { progressed = true; break; }

        }
        if (progressed)
          break;
      }
      if (progressed)
        continue;

      const preferTank = prio.find((id) => holdsOpen(id) && eclipseStrategy
        .TANK_IDS
        .indexOf(id) >= 0);
      const preferCarry = prio.find((id) => holdsOpen(id) && eclipseStrategy
        .CARRY_IDS
        .indexOf(id) >= 0);
      const order = ITEMS.filter((it) => !it.emblem && it.role !== "SPECIAL");
      const destFor = function(it: ItemDef): string | null | undefined { return it.role === "TANK"
        ? preferTank || preferCarry
        : preferCarry || preferTank; }
      for (let k = 0; k < order.length; k++) {
        const dest2 = destFor(order[k]);

        if (dest2 && give(dest2, order[k], `Pair leftover components — ${  order[k].short  } on ${  UNIT[dest2].name}`, true)) {
          progressed = true;
          break;
        }

      }
    }
    const places: PlaceRow[] = [];
    const addPlace = function(compId: string, unitId: string | null | undefined, why: string, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId])
        return;

      if (!(st.stars[unitId] > 0) || !eclipseStrategy.onSuggestedBoard(st, unitId))
        return;

      if ((slots[unitId] || 0) <= 0 || holdsTg(st, unitId))
        return;

      // Don't suggest parking a component the unit already wears.
      const _cb8 = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      if (_cb8)
        return;

      const _cb9 = places.some((p) => p.comp === compId);
      if (_cb9)
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      // Claim the slot so spatula+tear+rod don't all target a 1-slot unit.
      slots[unitId] = (slots[unitId] || 0) - 1;
    }

    if (reservedEmblem) {
      const park = (reservedEmblem as boolean | string) === true
        ? "varus"
        : reservedEmblem;
      addPlace("spatula", park, "for Lunar Emblem");
      addPlace("tear", park, "for Lunar Emblem");
    }

    COMP8
      .concat(["spatula", "pan"])
      .forEach((c) => {
      if (!(pool[c] > 0))
        return;

      let why = "";
      if (c === "spatula" && eclipse !== false && !ownEmblem)
        why = "for Lunar Emblem";
      else if (c === "spatula" && (pool.spatula || 0) >= 2)
        why = "for Tactician's Crown";
      else if (c === "spatula" && (pool.pan || 0) >= 1)
        why = "for Tactician's Cape";
      else if (c === "pan" && (pool.pan || 0) >= 2)
        why = "for Tactician's Shield";
      else if (c === "pan" && (pool.spatula || 0) >= 1)
        why = "for Tactician's Cape";

      addPlace(c, eclipseStrategy.bestHolder(c, st, eclipse, slots), why);
    });
    // Bench loot components (not in st.comps) still need a parking PLACE.
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp")
        return;

      addPlace(eq.id, eclipseStrategy.bestHolder(eq.id, st, eclipse, slots), "", i);
    });
    let pickLine = null;
    let need: { held: string[]; picks: string[] } | undefined;
    const leftoverIds = COMP8.filter((c) => pool[c] > 0);

    if (leftoverIds.length) {
      const picks: string[] = [];
      const addPick = function(id: string | null | undefined): void {
        if (!id || picks.length >= 3 || picks.indexOf(id) >= 0)
          return;

        picks.push(id);
      }
      prio.forEach((uid) => {
        const need = remainingBisNeed(st, uid, 3);
        UNIT[uid]
          .ranked
          .forEach((iid, idx) => {
          if (picks.length >= 3)
            return;

          const it = ITEM[iid];
          if (!it || it.emblem)
            return;

          const _cb10 = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
          if (_cb10)
            return;

          // Top-3 slots already filled by worn BiS + artifact credit — do not Need partners for them.
          if (idx < 3 && need.indexOf(iid) < 0)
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
      pickLine = needPairLine(leftoverIds, picks);
      need = { held: leftoverIds.slice(), picks: picks.slice() };
    }

    const result: SuggestBuildsResult = { builds: builds, places: places, pickLine: pickLine };

    if (need)
      result.need = need;

    return result;
  }

  isCompUseful(compId: string, st: CoachState, eclipse: EclipsePlan): boolean {

    if (compId === "spatula" || compId === "pan") {
      const _cb11 = ITEMS.some((it) => it.role === "SPECIAL" && it.a && it.b && (it.a === compId || it.b === compId));
      if (_cb11)
        return true;
    }

    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    for (let i = 0; i < prio.length; i++) {
      const uid = prio[i];
      if (!(st.stars[uid] > 0))
        continue;

      const ranked = UNIT[uid].ranked;
      const need = remainingBisNeed(st, uid, 3);
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it || it.emblem)
          continue;

        if (it.a !== compId && it.b !== compId)
          continue;

        const _cb12 = worn(st, uid).some((e) => e.kind === "item" && e.id === it.id);
        if (_cb12)
          continue;

        // Artifact credit already covers this top BiS slot — comps for it are not useful.
        if (j < 3 && need.indexOf(it.id) < 0)
          continue;

        return true;
      }
    }
    return false;
  }

  isItemUseful(itemId: string, unitId: string, st: CoachState, eclipse: EclipsePlan): boolean {
    const it = ITEM[itemId];
    if (!it)
      return false;

    if (it.emblem || it.role === "SPECIAL")
      return true;

    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    // Ranked on Aphelios/Alune is display-only — do not treat carry items there as useful.
    if (UNIT[unitId] && UNIT[unitId]
      .ranked
      .indexOf(itemId) >= 0 && eclipseStrategy
      .LUNAR_BODIES
      .indexOf(unitId) < 0)
      return true;

    for (let i = 0; i < prio.length; i++) {
      if (!(st.stars[prio[i]] > 0))
        continue;

      if (UNIT[prio[i]]
        .ranked
        .indexOf(itemId) >= 0)
        return true;
    }
    const roleOk = (it.role === "TANK" && eclipseStrategy
      .TANK_IDS
      .indexOf(unitId) >= 0) || (it.role === "CARRY" && eclipseStrategy
      .CARRY_IDS
      .indexOf(unitId) >= 0);
    return roleOk;
  }

  randomizeNotes(st: CoachState): string[] {
    if (!st.randomize)
      return [];

    const eclipse = eclOf(st);
    const notes: string[] = [];
    const seenComp: Record<string, boolean> = {};
    COMPS.forEach((c) => {
      if (!((st.comps[c.id] || 0) > 0))
        return;

      if (eclipseStrategy.isCompUseful(c.id, st, eclipse))
        return;

      if (seenComp[c.id])
        return;

      seenComp[c.id] = true;
      notes.push(`RANDOMIZE ${  compFull(c.id)  } instead of placing it`);
    });
    activeUnits().forEach((u) => {
      worn(st, u.id).forEach((e) => {

        if (e.kind === "comp") {
          if (eclipseStrategy.isCompUseful(e.id, st, eclipse))
            return;

          const key = `worn-${  e.id}`;
          if (seenComp[key])
            return;

          seenComp[key] = true;
          notes.push(`RANDOMIZE the ${  compFull(e.id)  } on ${  u.name}`);
          return;
        }

        if (e.kind !== "item")
          return;

        const it = ITEM[e.id];
        if (!it)
          return;

        if (eclipseStrategy.isItemUseful(e.id, u.id, st, eclipse))
          return;

        // Equipping onto a better unit wins over randomizing the same item.
        if (eclipseStrategy.itemDest(it, u.id, st, eclipse, {}))
          return;

        notes.push(`RANDOMIZE ${  it.name  } on ${  u.name}`);
      });
    });
    return notes;
  }

  /** When holding Reforgers, suggest stripping off-plan / low-value equipped gear. */
  reforgeNotes(st: CoachState): SuggestedAction[] {
    const qty = Math.max(0, num(st.reforger, 0));
    if (qty < 1)
      return [];

    const eclipse = eclOf(st);
    const prio = eclipse === false
      ? eclipseStrategy.PIVOT_PRIO
      : eclipseStrategy.ITEM_PRIO;
    const candidates: ReforgeCand[] = [];
    const seen: Record<string, boolean> = {};
    const onAnyRanked = function(iid: string): boolean {
      for (let i = 0; i < prio.length; i++) {
        if (UNIT[prio[i]] && UNIT[prio[i]]
          .ranked
          .indexOf(iid) >= 0)
          return true;
      }
      return false;
    }
    const preferClause = function(): string {
      const got: Record<string, boolean> = {};
      activeUnits().forEach((u) => {
        worn(st, u.id).forEach((e) => {
          if (e.kind === "item")
            got[e.id] = true;
        });
      });
      const hope: string[] = [];
      prio.forEach((uid) => {
        if (!(st.stars[uid] > 0) || !eclipseStrategy.onSuggestedBoard(st, uid) || hope.length >= 2)
          return;

        const ranked = UNIT[uid].ranked || [];
        for (let i = 0; i < ranked.length && hope.length < 2; i++) {
          const iid = ranked[i];
          if (got[iid] || !ITEM[iid] || ITEM[iid].emblem)
            continue;

          hope.push(`${ITEM[iid].name  } for ${  UNIT[uid].name}`);
        }
      });
      return (!hope.length)
        ? ""
        : (hope.length === 1)
        ? ` (prefer ${  hope[0]  })`
        : ` (prefer ${  hope[0]  } / ${  hope[1]  })`;
    }
    const addCand = function(score: number, label: string, unitId: string, unitName: string, eq: Equip | null, reason: string): void {
      const key = `${label  }|${  unitName}`;
      if (seen[key])
        return;

      seen[key] = true;
      candidates.push({
        score: score,
        label: label,
        unitId: unitId,
        unitName: unitName,
        eq: eq || null,
        reason: reason || "off-plan"
      });
    }
    activeUnits().forEach((u) => {
      if (!(st.stars[u.id] > 0))
        return;

      const held = worn(st, u.id);
      const counts: Record<string, number> = {};
      held.forEach((e) => {

        if (e.kind === "comp") {
          if (e.id === "spatula" || e.id === "pan")
            return;

          if (eclipseStrategy.isCompUseful(e.id, st, eclipse))
            return;

          addCand(REFORGE_SCORE_JUNK_COMP, compFull(e.id), u.id, u.name, { kind: "comp", id: e.id }, "junk component");
          return;
        }

        if (e.kind !== "item")
          return;

        const it = ITEM[e.id];
        if (!it || it.emblem || it.role === "SPECIAL")
          return;

        counts[e.id] = (counts[e.id] || 0) + 1;
        const rank = eclipseStrategy.itemRank(u.id, e.id);
        // Keep BiS / on-plan items already on the right holder.
        if (rank < ITEM_RANK_NONE)
          return;

        // Better holder with free slots — MOVE owns that, not reforge.
        if (eclipseStrategy.itemDest(it, u.id, st, eclipse, {}))
          return;

        const wrongRole = (it.role === "CARRY" && eclipseStrategy
          .TANK_IDS
          .indexOf(u.id) >= 0) ||
          (it.role === "TANK" && eclipseStrategy
            .CARRY_IDS
            .indexOf(u.id) >= 0);
        const planned = onAnyRanked(e.id);
        const usefulHere = eclipseStrategy.isItemUseful(e.id, u.id, st, eclipse);
        // Off-plan junk, wrong role, or stuck plan item on the wrong unit.

        if (!usefulHere || wrongRole || !planned) {
          const reason = wrongRole
            ? "wrong role"
            : planned
              ? "stuck on wrong holder"
              : "off-plan";
          addCand(wrongRole
            ? REFORGE_SCORE_WRONG_ROLE
            : planned
              ? REFORGE_SCORE_STUCK
              : REFORGE_SCORE_OFF_PLAN, it.name, u.id, u.name, { kind: "item", id: e.id }, reason);
        }

      });
      Object
        .keys(counts)
        .forEach((iid) => {
        if (counts[iid] < 2)
          return;

        const it = ITEM[iid];
        if (!it || it.emblem || it.role === "SPECIAL")
          return;

        if (eclipseStrategy.relocateDest(st, it, u.id, eclipse, {}))
          return;

        addCand(REFORGE_SCORE_DUPE, it.name, u.id, u.name, { kind: "item", id: iid }, "duplicate");
      });
    });
    candidates.sort((a, b) => b.score - a.score);
    const prefer = preferClause();
    // preferClause returns " (prefer X)" — use as why only (don't bake into text twice).
    const preferWhy = prefer
      ? prefer
        .replace(/^\s*\(/, "")
        .replace(/\)$/, "")
        .trim()
      : "";
    const cap = Math.min(qty, 3);
    return candidates
      .slice(0, cap)
      .map((c) => ({
        text: `REFORGE Take ${  c.label  } off ${  c.unitName}`,
        why: preferWhy || c.reason,
        move: c.eq
          ? { kind: "reforge", from: c.unitId, eq: c.eq }
          : null
      }));
  }

  suggestedActions(st: CoachState, focus: DecideResult, spots: PlacementNotes, mistakes: CoachNote[], built: SuggestBuildsResult): SuggestedAction[] {
    // ASAP order: HP → board → items → craft → econ → later
    const buckets: Record<string, SuggestedAction[]> = { hp: [], board: [], items: [], craft: [], econ: [], later: [] };
    const seen: Record<string, boolean> = {};
    const noteText = function(raw: CoachNote | null | undefined): string {
      return (raw && typeof raw === "object")
        ? String(raw.text || "")
        : String(raw || "");
    }
    const noteMove = function(raw: CoachNote | null | undefined): MoveAction | null {
      return raw && typeof raw === "object" && raw.move
        ? raw.move
        : null;
    }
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
        : (/^MOVE Kayle next to/.test(t))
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
        : (/^MOVE tank items/.test(t))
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
    }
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
    const craftText = function(b: BuildRow): string {
      const swap = b.off
        ? eclipseStrategy.swapOffClause(st, b.unit, b.off, focus.eclipse)
        : null;
      return craftLine(b.item, b.unitName, swap);
    }
    // Slots these COMBINE/PLACE/MOVE lines already claim, so a bench item is not sent to a full unit.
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
      if (!b.have || !eclipseStrategy.onSuggestedBoard(st, b.unit))
        return;

      // Defense: never emit COMBINE for an item the target already wears (e.g. second Spirit Visage).
      const alreadyWorn = !!(b.item && worn(st, b.unit).some((e) => e.kind === "item" && e.id === b
        .item
        .id));
      if (alreadyWorn)
        return;

      add(craftText(b), i, null, null, eclipseStrategy.combineWhy(b.note, b.item, b.unit));
      // Crafts that need a free slot claim it so completed loot does not pile onto the same unit.
      if (!b.off && b.item)
        reserveSlot(b.unit, { kind: "item", id: b
          .item
          .id });
    });
    (built.places || []).forEach((p) => {
      // Never MOVE/PLACE onto a full unit (or Thief's Gloves holder).
      if (!p.unit)
        return;

      if (!(st.stars[p.unit] > 0))
        return;

      if (!eclipseStrategy.onSuggestedBoard(st, p.unit))
        return;

      if (holdsTg(st, p.unit))
        return;

      if (freeSlots(st, p.unit) <= 0)
        return;

      const full = compFull(p.comp);
      const used = (mistakes || []).some((line) => noteText(line).indexOf("COMBINE ") === 0 && noteText(line).indexOf(full) >= 0);
      if (used)
        return;

      if (st.randomize && !eclipseStrategy.isCompUseful(p.comp, st, focus.eclipse) && p.comp !== "spatula" && p.comp !== "pan")
        return;

      const holders: string[] = [];
      activeUnits().forEach((u) => {
        const _cb13 = worn(st, u.id).some((e) => e.kind === "comp" && e.id === p.comp);
        if (_cb13)
          holders.push(u.id);
      });
      const elsewhere = holders.filter((id) => id !== p.unit);
      const why = eclipseStrategy.placeCompWhy(p.comp, p.unit, p.why, st);
      const fromBench = (st.comps[p.comp] || 0) > 0;
      const fromLoot = p.loot != null;
      const canClick = (fromBench || fromLoot) && freeSlots(st, p.unit) > 0;
      const place = !canClick
        ? null
        : fromLoot
          ? { loot: p.loot, unit: p.unit }
          : { comp: p.comp, unit: p.unit };
      // Destination already wears this component — never MOVE/PLACE a duplicate onto them.
      if (holders.indexOf(p.unit) >= 0)
        return;

      // Dest already finished a double-comp item from this leftover (e.g. Warmog's = belt+belt).
      const doneSameLine = worn(st, p.unit).some((e) => {
        if (e.kind !== "item" || !ITEM[e.id])
          return false;

        const it = ITEM[e.id];
        return it.a === p.comp && it.b === p.comp;
      });

      if (elsewhere.length) {
        // Bench/loot has a spare copy — place that; leave an already-parked copy alone.

        if (fromBench || fromLoot) {
          add(`PLACE ${  full  } on ${  UNIT[p.unit].name}`, null, place, null, why);
          reserveSlot(p.unit, { kind: "comp", id: p.comp });
          return;
        }

        // Don't bounce a leftover onto a unit that already consumed that component line.
        if (doneSameLine)
          return;

        const movePlace = { comp: p.comp, unit: p.unit, from: elsewhere[0] };
        add(`MOVE ${  full  } off ${  UNIT[elsewhere[0]].name  } onto ${  UNIT[p.unit].name}`, null, movePlace, null, why);
        releaseWorn(elsewhere[0], { kind: "comp", id: p.comp });
        reserveSlot(p.unit, { kind: "comp", id: p.comp });
        return;
      }

      // Still PLACE from bench/loot even if dest finished a same-comp double (Deathcap holder
      // may still want Rageblade/JG). Only MOVEs are blocked by doneSameLine above.
      add(`PLACE ${  full  } on ${  UNIT[p.unit].name}`, null, place, null, why);
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    const freeParkSlots = function(): SlotMap {
      const s: SlotMap = {};
      activeUnits().forEach((u) => { s[u.id] = freeSlots(virt, u.id); });
      return s;
    }
    const allActions = function(): SuggestedAction[] {
      return buckets
        .hp
        .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
    }
    const actionCoversComp = function(compId: string): boolean {
      return allActions().some((a) => {
        if (a.place && a
          .place
          .comp === compId)
          return true;

        if (a.place && a
          .place
          .loot != null) {
          const eq = sanitizeLoot(st.loot)[a.place.loot];
          if (eq && eq.kind === "comp" && eq.id === compId)
            return true;
        }

        if (a.craft != null) {
          const b = (built.builds || [])[a.craft];
          const rec = b && b.item
            ? recipeOf(b.item, "set18")
            : null;
          if (rec && (rec.a === compId || rec.b === compId))
            return true;
        }

        return false;
      });
    }
    // Safety net: never leave a loose bench/loot component silent when a free holder exists.
    COMP8
      .concat(["spatula", "pan"])
      .forEach((c) => {
      if (!((st.comps[c] || 0) > 0) || actionCoversComp(c))
        return;

      if (st.randomize && !eclipseStrategy.isCompUseful(c, st, focus.eclipse) && c !== "spatula" && c !== "pan")
        return;

      const dest = eclipseStrategy.bestHolder(c, st, focus.eclipse, freeParkSlots());
      if (!dest || freeSlots(virt, dest) <= 0 || holdsTg(virt, dest))
        return;

      const _cb14 = worn(st, dest).some((e) => e.kind === "comp" && e.id === c);
      if (_cb14)
        return;

      let spatWhy = "";
      if (c === "spatula" && focus.eclipse !== false && !eclipseStrategy.ownsLunarEmblem(st))
        spatWhy = "for Lunar Emblem";
      else if (c === "spatula" && (st
        .comps
        .spatula || 0) >= 2)
        spatWhy = "for Tactician's Crown";
      else if (c === "spatula" && (st
        .comps
        .pan || 0) >= 1)
        spatWhy = "for Tactician's Cape";
      else if (c === "pan" && (st
        .comps
        .pan || 0) >= 2)
        spatWhy = "for Tactician's Shield";
      else if (c === "pan" && (st
        .comps
        .spatula || 0) >= 1)
        spatWhy = "for Tactician's Cape";

      add(`PLACE ${  compFull(c)  } on ${  UNIT[dest].name}`, null, { comp: c, unit: dest }, null,
        eclipseStrategy.placeCompWhy(c, dest, spatWhy, st));
      reserveSlot(dest, { kind: "comp", id: c });
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq)
        return;

      if (eq.kind === "comp") {
        if (actionCoversComp(eq.id))
          return;

        if (st.randomize && !eclipseStrategy.isCompUseful(eq.id, st, focus.eclipse) && eq.id !== "spatula" && eq.id !== "pan")
          return;

        const cDest = eclipseStrategy.bestHolder(eq.id, st, focus.eclipse, freeParkSlots());
        if (!cDest || freeSlots(virt, cDest) <= 0 || holdsTg(virt, cDest))
          return;

        const _cb15 = worn(st, cDest).some((e) => e.kind === "comp" && e.id === eq.id);
        if (_cb15)
          return;

        add(`PLACE ${  compFull(eq.id)  } on ${  UNIT[cDest].name}`, null, { loot: i, unit: cDest }, null,
          eclipseStrategy.placeCompWhy(eq.id, cDest, "", st));
        reserveSlot(cDest, { kind: "comp", id: eq.id });
        return;
      }

      if (eq.kind !== "item")
        return;

      const it = ITEM[eq.id];
      if (!it)
        return;

      // itemDest: primary carries / tanks first, then Lunar-backliner overflow for carry loot.
      // Do not use relocateDest's any-slot fallback — that parks BT/TG on Sejuani/Leona and
      // itemNotes MOVEs them back (PLACE↔REMOVE loop). No holder → leave on the bench.
      const dest = eclipseStrategy.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || !(st.stars[dest] > 0) || !eclipseStrategy.onSuggestedBoard(st, dest))
        return;

      if (holdsTg(virt, dest))
        return;

      if (it.id === "tg"
        ? freeSlots(virt, dest) < 3
        : freeSlots(virt, dest) <= 0)
        return;

      add(`PLACE ${  it.name  } on ${  UNIT[dest].name}`, null, { loot: i, unit: dest }, null,
        eclipseStrategy.placeItemWhy(it, dest, st, focus.eclipse));
      reserveSlot(dest, { kind: "item", id: it.id });
    });
    const listNames = function(names: string[]): string {
      return (names.length <= 1)
        ? names[0] || ""
        : (names.length === 2)
        ? `${names[0]  } and ${  names[1]}`
        : `${names
          .slice(0, -1)
          .join(", ")  }, and ${  names[names.length - 1]}`;
    }
    const randLines = eclipseStrategy.randomizeNotes(st);
    const randItem: Record<string, boolean> = {};
    randLines.forEach((line) => {
      if (line.indexOf("RANDOMIZE ") !== 0)
        return;

      if (line.indexOf(" instead of placing") >= 0)
        return;

      const rest = line.slice(10);
      const onAt = rest.lastIndexOf(" on ");
      if (onAt < 0)
        return;

      let name = rest.slice(0, onAt);
      if (name.indexOf("the ") === 0)
        name = name.slice(4);

      randItem[name] = true;
    });
    const preferEquip: Record<string, boolean> = {};
    /** "equip" | "bench" | null for this item's MOVE/SWAP clause only (compound-safe). */
    const itemOffKind = function(line: string, name: string): string | null {
      const keys = [`MOVE ${  name  } off `, `SWAP ${  name  } off `];
      for (let i = 0; i < keys.length; i++) {
        const at = line.indexOf(keys[i]);
        if (at < 0)
          continue;

        let tail = line.slice(at);
        const end = tail.indexOf(". ");
        if (end >= 0)
          tail = tail.slice(0, end);

        if (tail.indexOf(" onto ") >= 0)
          return "equip";

        if (tail.indexOf(" to the bench") >= 0)
          return "bench";
      }
      return null;
};
(mistakes || []).forEach((raw) => {
      const line = noteText(raw);
      Object
        .keys(randItem)
        .forEach((name) => {
        if (itemOffKind(line, name) === "equip")
          preferEquip[name] = true;
      });
    });
    const reforgeLines = eclipseStrategy.reforgeNotes(st);
    const reforgeOff: Record<string, boolean> = {};
    reforgeLines.forEach((raw) => {
      // "REFORGE Take NAME off UNIT …"
      const m = /^REFORGE Take (.+) off ([^(]+)/.exec(noteText(raw));
      if (!m)
        return;

      reforgeOff[`${m[1]  }|${  m[2].trim()}`] = true;
    });
    (mistakes || []).forEach((raw) => {
      const line = noteText(raw);
      let move = noteMove(raw);
      let why = eclipseStrategy.noteWhy(raw);
      let text = line;

      if (line.indexOf("BUILD ") === 0 && line.slice(-" for Kayle".length) === " for Kayle") {
        const made: Record<string, boolean> = {};
        (built.builds || []).forEach((b) => {
          if (b.unit === "kayle")
            made[b.item.name] = true;
        });
        const body = line.slice(6, line.length - " for Kayle".length);
        const parts = body
          .split(", ")
          .map((s) => s.indexOf("and ") === 0
          ? s.slice(4)
          : s);
        const left = parts.filter((n) => n && !made[n]);
        if (!left.length)
          return;

        if (left.length !== parts.length)
          text = `BUILD ${  listNames(left)  } for Kayle`;

        move = null;
        why = "";
      }

      // Drop simple MOVE/SWAP-to-bench when RANDOMIZE owns that item (keep compound equip lines).
      const dropBench = text.indexOf(". ") < 0 && Object
        .keys(randItem)
        .some((name) => !preferEquip[name] && itemOffKind(text, name) === "bench");
      if (dropBench)
        return;

      // Prefer REFORGE over parking the same junk on the bench.

      if (text.indexOf(". ") < 0) {
        const benchMove = /^MOVE (.+) off (.+) to the bench$/.exec(text);
        if (benchMove && reforgeOff[`${benchMove[1]  }|${  benchMove[2]}`])
          return;
      }

      add(text, null, null, move, why);
    });
    randLines.forEach((line) => {
      const rest = line.indexOf("RANDOMIZE ") === 0
        ? line.slice(10)
        : "";
      const onAt = rest.lastIndexOf(" on ");

      if (onAt >= 0) {
        let name = rest.slice(0, onAt);
        if (name.indexOf("the ") === 0)
          name = name.slice(4);

        if (preferEquip[name])
          return;
      }

      add(line, null);
    });
    reforgeLines.forEach((raw) => {
      add(noteText(raw), null, null, noteMove(raw), eclipseStrategy.noteWhy(raw));
    });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return allActions();
  }}
const eclipseStrategy = new EclipseStrategy();

registerStrategy("set18", {
  id: "eclipse",
  name: "Eclipse",
  rankOrder: eclipseStrategy.STRIP_ORDER,
  pivotPrio: eclipseStrategy.PIVOT_PRIO,
  itemPrio: eclipseStrategy.ITEM_PRIO,
  star3: eclipseStrategy.STAR3,
  front: eclipseStrategy.FRONT,
  tankIds: eclipseStrategy.TANK_IDS,
  carryIds: eclipseStrategy.CARRY_IDS,
  backLunar: eclipseStrategy.BACK_LUNAR,
  posFront: eclipseStrategy.POS_FRONT,
  posStd: eclipseStrategy.POS_STD,
  posDbl: eclipseStrategy.POS_DBL,
  targetTraits: eclipseStrategy.TARGET_TRAITS,
  decide: eclipseStrategy.decide,
  suggestBuilds: eclipseStrategy.suggestBuilds,
  placementNotes: eclipseStrategy.placementNotes,
  itemNotes: eclipseStrategy.itemNotes,
  suggestedActions: eclipseStrategy.suggestedActions,
  suggestPositions: eclipseStrategy.suggestPositions,
  eclipsePlan: eclipseStrategy.eclipsePlan,
  hasLunarEmblem: eclipseStrategy.hasLunarEmblem,
  relocateDest: eclipseStrategy.relocateDest,
  itemDest: eclipseStrategy.itemDest,
  /* Exposed for strategy unit tests; not a shared game API. */
  saveLine: eclipseStrategy.saveLine,
  buyXpLine: eclipseStrategy.buyXpLine,
  /* Gold Eclipse artifact column, best placement lift first. Holders are units this coach plays. */
  artifacts: [
    { name: "Seeker's Armguard", icon: "../assets/artifact-seekers-armguard.png", holder: "Kayle", note: "Takedowns grant armor, magic resist, and ability power." },
    { name: "Lightshield Crest", icon: "../assets/artifact-lightshield-crest.png", holder: "Sejuani", note: "Shields the lowest-health ally based on her armor and magic resist." },
    { name: "Flickerblades", icon: "../assets/artifact-flickerblades.png", holder: "Kayle", note: "Attacks stack attack speed. Every third attack also adds attack damage and ability power." },
    { name: "Void Gauntlet", icon: "../assets/artifact-void-gauntlet.png", holder: "Sejuani", note: "Stores health during the fight, then bursts it as magic damage when she dies." },
    { name: "Wit's End", icon: "../assets/artifact-wits-end.png", holder: "Kayle", note: "Attacks deal bonus magic damage and heal her." },
    { name: "The Indomitable", icon: "../assets/artifact-the-indomitable.png", holder: "Sejuani", note: "More health and unstoppable. She pulls her target into melee range." },
    { name: "Infinity Force", icon: "../assets/artifact-infinity-force.png", holder: "Diana", note: "A large pile of health, damage, attack speed, and resistances." },
    { name: "Statikk Shiv", icon: "../assets/artifact-statikk-shiv.png", holder: "Kayle", note: "Every third attack shocks nearby enemies for magic damage." },
    { name: "Hullcrusher", icon: "../assets/artifact-hullcrusher.png", holder: "Sejuani", note: "If she has no adjacent allies, she gains health and damage at combat start." },
    { name: "Zhonya's Paradox", icon: "../assets/artifact-zhonyas-paradox.png", holder: "Diana", note: "Once per fight, at low health, she becomes untargetable." }
  ]
});
