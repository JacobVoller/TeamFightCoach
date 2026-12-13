/* Coach state: stars/gear defaults, sanitize, XP/stage helpers. */

class CoachStateStore {

  emptyStars(): StarMap {
    const o: StarMap = {};
    activeUnits().forEach(u => { o[u.id] = 0; });
    return o;
  }

  /** Bench fodder counts (extra 1★ copies beyond star level); default 0 per active unit. */
  emptyExtras(): ExtrasMap {
    const o: ExtrasMap = {};
    activeUnits().forEach(u => { o[u.id] = 0; });
    return o;
  }

  emptyComps(): CompBag {
    const o: CompBag = {};
    COMPS.forEach(c => { o[c.id] = 0; });
    return o;
  }

  emptyGear(): GearTable {
    const o: GearTable = {};
    activeUnits().forEach(u => { o[u.id] = [null, null, null]; });
    return o;
  }

  /** Zero stars/gear/extras and drop placed units that are not in the active set roster. */
  isolateRoster(st: CoachState): CoachState {
    const allow: Record<string, boolean> = {};
    activeUnits().forEach(u => { allow[u.id] = true; });
    const stars = emptyStars();
    Object
      .keys(st.stars || {})
      .forEach(id => {
      if (!allow[id])
        return;

      const n = Math.floor(Number((st.stars || {})[id]));
      stars[id] = Number.isFinite(n) && n > 0
        ? Math.min(3, n)
        : 0;
    });
    const extras = emptyExtras();
    Object
      .keys(st.extras || {})
      .forEach(id => {
      if (!allow[id])
        return;

      const n = Math.floor(Number((st.extras || {})[id]));
      extras[id] = Number.isFinite(n) && n > 0
        ? Math.min(5, n)
        : 0;
    });
    const gear = emptyGear();
    const rawGear = st.gear || {};
    activeUnits().forEach(u => {
      const src = rawGear[u.id];
      if (!Array.isArray(src))
        return;

      for (let i = 0; i < 3; i++) {
        const e = src[i];
        if (isEquip(e))
          gear[u.id][i] = { kind: e.kind, id: e.id };
      }
    });
    const placed = sanitizePlaced((st.placed || []).filter(p => p && allow[p.id]));
    return Object.assign({}, st, { stars: stars, extras: extras, gear: gear, placed: placed });
  }

  sanitizeStars(raw: unknown): StarMap {
    const o = emptyStars();
    if (!raw || typeof raw !== "object")
      return o;

    const table = raw as Record<string, unknown>;
    activeUnits().forEach(u => {
      const n = Math.floor(Number(table[u.id]));
      o[u.id] = Number.isFinite(n) && n > 0
        ? Math.min(3, n)
        : 0;
    });
    return o;
  }

  /** Sanitize extras map: active-set ids only, floor to int, clamp 0–5. */
  sanitizeExtras(raw: unknown): ExtrasMap {
    const o = emptyExtras();
    if (!raw || typeof raw !== "object")
      return o;

    const table = raw as Record<string, unknown>;
    activeUnits().forEach(u => {
      const n = Math.floor(Number(table[u.id]));
      o[u.id] = Number.isFinite(n) && n > 0
        ? Math.min(5, n)
        : 0;
    });
    return o;
  }

  /** Sanitize the first-obtained map: active-set unit ids with a non-empty stage string. Missing/invalid → {}. */
  sanitizeAcquired(raw: unknown): Record<string, string> {
    const o: Record<string, string> = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      return o;

    const table = raw as Record<string, unknown>;
    activeUnits().forEach(u => {
      const v = table[u.id];
      if (typeof v === "string" && v.trim())
        o[u.id] = v.trim();
    });
    return o;
  }

  defaultState(): CoachState {
    const resolved = resolveSetAndStrategy("", "");
    applyActiveFromState(resolved);
    return {
      level: "3", xp: "0", gold: "0", hp: "100", stage: "2-1", players: "8", reforger: "0",
      randomize: false, interestDisabled: false, cheapLevels: false, hideOptionalOrderSteps: false,
      set: resolved.set, strategy: resolved.strategy,
      stars: emptyStars(), extras: emptyExtras(),
      comps: emptyComps(), gear: emptyGear(), loot: [], placed: []
    };
  }

  sanitizeLoot(raw: unknown): Equip[] {
    return (!Array.isArray(raw))
      ? []
      : raw
        .filter(isEquip)
        .map(e => ({ kind: e.kind, id: e.id }))
        .slice(0, LOOT_CAP);
  }

  /**
   * The bench piece an id IS: a component id is a comp, any other known id (completed item, emblem,
   * artifact, Tactician item) is an item. null when the id is unknown. The drag payload's kind label is
   * never trusted, so a component can not be filed as an item (or the reverse) by a mislabeled drop.
   */
  benchEquipOf(id: unknown): Equip | null {
    const key = String(id || "");
    const kind: EquipKind = (benchSectionOf({ id: key }) === "comps")
      ? "comp"
      : "item";
    const eq: Equip = { kind: kind, id: key };
    return isEquip(eq)
      ? eq
      : null;
  }

  /** Bench section a piece belongs to: components live in the `comps` bag, everything else on the `loot` strip. */
  benchSectionOf(eq: { id: string }): BenchSection {
    const isComp = COMPS.some(c => c.id === eq.id);
    return isComp
      ? "comps"
      : "loot";
  }

  /** Add one piece to the section it belongs to (never mutates `bench`). */
  benchAdd(bench: BenchFields, eq: Equip): BenchFields {
    const comps = Object.assign({}, bench.comps);
    const loot = sanitizeLoot(bench.loot);

    if (benchSectionOf(eq) === "comps") {
      comps[eq.id] = Math.min(COMP_BENCH_CAP, (comps[eq.id] || 0) + 1);
      return { comps: comps, loot: loot };
    }

    loot.push({ kind: eq.kind, id: eq.id });
    return { comps: comps, loot: loot.slice(0, LOOT_CAP) };
  }

  /**
   * Self-heal a mis-sectioned bench: any component sitting on the loot strip (saved by an older build,
   * an imported game file, or a worn piece stripped to the bench) moves into the comps bag. Returns the
   * same object when nothing is out of place.
   */
  normalizeBench<T extends BenchFields>(st: T): T {
    const strip = Array.isArray(st.loot)
      ? st.loot
      : [];
    const stray = strip.filter(e => !!e && benchSectionOf(e) === "comps");
    if (!stray.length)
      return st;

    const comps = Object.assign({}, st.comps);
    stray.forEach((e) => { comps[e.id] = Math.min(COMP_BENCH_CAP, (comps[e.id] || 0) + 1); });
    const loot = strip.filter(e => !e || benchSectionOf(e) !== "comps");
    return Object.assign({}, st, { comps: comps, loot: loot });
  }

  /**
   * XP needed to advance from `level` to the next.
   * When `cheapLevels` (TFT "Levels Cost 2 Less XP"): max(2, normal − 2)
   * so early 2-XP levels stay at 2 and never go free.
   */
  xpCap(level: number, cheapLevels?: boolean): number {
    const need = XP_TO_NEXT[level];
    return (need == null)
      ? 0
      : cheapLevels
      ? Math.max(2, need - 2)
      : need;
  }

  clampXp(level: string | number | null | undefined, xp: string | number | null | undefined, cheapLevels?: boolean): number {
    const cap = xpCap(Math.min(10, Math.max(1, num(level, 3))), !!cheapLevels);
    return (cap <= 0)
      ? 0
      : Math.max(0, Math.min(cap - 1, num(xp, 0)));
  }

  xpToReach(level: string | number | null | undefined, xp: string | number | null | undefined, target: string | number | null | undefined, cheapLevels?: boolean): number {
    let cur = Math.min(10, Math.max(1, num(level, 3)));
    let remXp = clampXp(cur, xp, cheapLevels);
    const goal = Math.min(10, Math.max(cur, num(target, cur)));
    let total = 0;
    while (cur < goal) {
      const need = xpCap(cur, cheapLevels);
      if (need <= 0)
        break;

      total += Math.max(0, need - remXp);
      remXp = 0;
      cur += 1;
    }
    return total;
  }

  goldToBuyXp(xpAmount: number): number {
    return (!(xpAmount > 0))
      ? 0
      : Math.ceil(xpAmount / 4) * 4;
  }

  sanitizeGear(raw: unknown, placedRaw?: unknown): GearTable {
    const o = emptyGear();
    let used = false;

    if (raw && typeof raw === "object") {
      const table = raw as Record<string, unknown>;
      activeUnits().forEach(u => {
        const src = table[u.id];
        if (!Array.isArray(src))
          return;

        let filled = false;
        for (let i = 0; i < 3; i++) {
          const e = src[i];
          if (!isEquip(e))
            continue;

          o[u.id][i] = { kind: e.kind, id: e.id };
          filled = true;
        }
        if (filled)
          used = true;
      });
    }

    if (!used && Array.isArray(placedRaw)) {
      placedRaw.forEach(row => {
        if (!row || typeof row !== "object")
          return;

        const id = String((row as { id?: unknown }).id || "");
        if (!o[id])
          return;

        heldOf(row as { items?: unknown }).forEach((e, i) => {
          if (i < 3)
            o[id][i] = { kind: e.kind, id: e.id };
        });
      });
    }

    return o;
  }

  sanitizePlaced(raw: unknown): PlacedUnit[] {
    if (!Array.isArray(raw))
      return [];

    const allow: Record<string, boolean> = {};
    activeUnits().forEach(u => { allow[u.id] = true; });
    const out: PlacedUnit[] = [];
    const seen: Record<string, boolean> = {};
    const taken: Record<string, boolean> = {};
    raw.forEach(row => {
      if (!row || typeof row !== "object")
        return;

      const rec = row as { id?: unknown; pos?: unknown; stars?: unknown };
      const id = String(rec.id || "");
      if (!allow[id] || seen[id])
        return;

      const pos = rec.pos;
      if (!Array.isArray(pos) || pos.length !== 2)
        return;

      const r = Number(pos[0]);
      const c = Number(pos[1]);
      const badR = !Number.isInteger(r) || r < 0 || r >= BOARD_ROWS;
      const badC = !Number.isInteger(c) || c < 0 || c >= BOARD_COLS;
      if (badR || badC)
        return;

      const key = `${r  },${  c}`;
      if (taken[key])
        return;

      const stars = rec.stars === 2 || rec.stars === 3
        ? rec.stars
        : 1;
      seen[id] = true;
      taken[key] = true;
      out.push({ id: id, pos: [r, c], stars: stars });
    });
    return out;
  }

  starsFromPlaced(placed: PlacedUnit[]): StarMap {
    const o = emptyStars();
    placed.forEach(p => { o[p.id] = p.stars || 1; });
    return o;
  }

  syncBoard(st: CoachState, placed: PlacedUnit[]): CoachState {
    // Keep ownership for units not on the board (owned backlog beyond boardCap).
    const stars = Object.assign(emptyStars(), st.stars || {});
    placed.forEach(p => { stars[p.id] = p.stars || 1; });
    return Object.assign({}, st, { placed: placed, stars: stars });
  }

  eclOf(st: CoachState): EclipsePlan {
    // Resolve from st (not activeStrategy) so recommend() can inject a strategy without the registry.
    const s = coach
      .sets
      .strategyFor(st);
    return (!s)
      ? null
      : s.eclipsePlan(
      ownedIds(st.stars || emptyStars()),
      st
        .comps
        .spatula,
      st
        .comps
        .tear,
      st.stage,
      hasLunarEmblem(st)
    );
  }

  traitTint(hex: string): string {
    const m = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || ""));
    if (!m)
      return "rgba(140,144,150,0.28)";

    const n = parseInt(m[1], 16);
    const r = (n >> RGB_RED_SHIFT) & BYTE_MASK;
    const g = (n >> 8) & BYTE_MASK;
    const b = n & BYTE_MASK;
    return `rgba(${  r  },${  g  },${  b  },0.28)`;
  }

  unitBg(u: UnitDef): string {
    const colors = activeTraitColors();
    for (let i = 0; i < (u.traits || []).length; i++) {
      const hex = colors[u.traits[i]];
      if (hex)
        return this.traitTint(hex);

    }
    return "rgba(140,144,150,0.28)";
  }

  num(s: string | number | null | undefined, fallback: number): number {
    const n = parseInt(s as string, 10);
    return Number.isFinite(n)
      ? n
      : fallback;
  }

  stageGe(a: string, b: string): boolean {
    const as = a
      .split("-")
      .map(x => parseInt(x, 10));
    const bs = b
      .split("-")
      .map(x => parseInt(x, 10));
    return as[0] > bs[0] || (as[0] === bs[0] && as[1] >= bs[1]);
  }

  ownedIds(stars: StarMap): string[] {
    return activeUnits()
      .map(u => u.id)
      .filter(id => (stars[id] || 0) > 0);
  }

  nextInterest(gold: number): number | null {
    return (gold >= GOLD_INTEREST)
      ? null
      : Math.floor(gold / 10) * 10 + 10;
  }

  missing3(stars: StarMap, ids: string[]): string | null {
    for (let i = 0; i < ids.length; i++) {

      if ((stars[ids[i]] || 0) < 3)
        return ids[i];

    }
    return null;
  }
}
