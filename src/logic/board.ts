/* Hex board placement and board-cap helpers. */
class HexBoard {

  hexNeighbors(r: number, c: number): PosCoord[] {
    const raw: PosCoord[] = r % 2 === 0
      ? [[r, c - 1], [r, c + 1], [r - 1, c - 1], [r - 1, c], [r + 1, c - 1], [r + 1, c]]
      : [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c + 1]];
    return raw.filter(p => p[0] >= 0 && p[0] < BOARD_ROWS && p[1] >= 0 && p[1] < BOARD_COLS);
  }

  areAdj(a: PosCoord, b: PosCoord): boolean {
    return hexNeighbors(a[0], a[1]).some(p => p[0] === b[0] && p[1] === b[1]);
  }

  firstEmpty(placed: PlacedUnit[], prefer: PosCoord | null | undefined): PosCoord | null {
    const taken: Record<string, boolean> = {};
    placed.forEach(p => { taken[p.pos.join(",")] = true; });
    if (prefer && !taken[prefer.join(",")])
      return prefer;

    const order: PosCoord[] = [];
    if (prefer)
      for (let c = 0; c < BOARD_COLS; c++) order.push([prefer[0], c]);

    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c2 = 0; c2 < BOARD_COLS; c2++)
        order.push([r, c2]);

    }
    for (let i = 0; i < order.length; i++) {

      if (!taken[order[i].join(",")])
        return order[i];

    }
    return null;
  }

  placeUnit(placed: PlacedUnit[], id: string, pos: PosCoord, stars: number): PlacedUnit[] {
    const next = placed.filter(p => p.id !== id && p
      .pos
      .join(",") !== pos.join(","));
    const s = stars === 0
      ? 1
      : stars;
    next.push({ id: id, pos: pos, stars: s });
    return next;
  }

  moveOrSwap(placed: PlacedUnit[], from: PosCoord, to: PosCoord): PlacedUnit[] {
    if (from[0] === to[0] && from[1] === to[1])
      return placed;

    const a = placed.find(p => p.pos[0] === from[0] && p.pos[1] === from[1]);
    if (!a)
      return placed;

    const b = placed.find(p => p.pos[0] === to[0] && p.pos[1] === to[1]);
    return placed.map(p => {
      return (p.id === a.id)
        ? Object.assign({}, p, { pos: to })
        : (b && p.id === b.id)
        ? Object.assign({}, p, { pos: from })
        : p;
    });
  }

  removeUnit(placed: PlacedUnit[], id: string): PlacedUnit[] {
    return placed.filter(p => p.id !== id);
  }

  colsCentered(n: number): number[] {
    const start = Math.max(0, Math.floor((BOARD_COLS - n) / 2));
    const cols: number[] = [];
    for (let i = 0; i < n; i++) cols.push(start + i);
    return cols;
  }

  anchorMid(ids: string[], anchor: string): string[] {
    if (ids.indexOf(anchor) < 0)
      return ids.slice();

    const rest = ids.filter(id => id !== anchor);
    rest.splice(Math.floor(ids.length / 2), 0, anchor);
    return rest;
  }

  sortByStars(ids: string[], byId: Record<string, PlacedUnit | undefined>, preferred: string[]): string[] {
    return ids
      .slice()
      .sort((a, b) => {
      let pa = preferred.indexOf(a);
      let pb = preferred.indexOf(b);
      if (pa < 0)
        pa = BOARD_PRIO_NONE;

      if (pb < 0)
        pb = BOARD_PRIO_NONE;

      if (pa !== pb)
        return pa - pb;

      const sa = (byId[a] && byId[a].stars) || 0;
      const sb = (byId[b] && byId[b].stars) || 0;
      return sb - sa;
    });
  }

  colsCenterFirst(n: number): number[] {
    const cols = colsCentered(n);
    const mid = (BOARD_COLS - 1) / 2;
    return cols
      .slice()
      .sort((a, b) => {
      const da = Math.abs(a - mid);
      const db = Math.abs(b - mid);
      return (da !== db)
        ? da - db
        : a - b;
    });
  }

  /** Pool of owned units (stars + placed) for board selection — active set only. */
  ownedPlacedPool(st: CoachState, placed: PlacedUnit[]): PlacedUnit[] {
    const allow: Record<string, boolean> = {};
    activeUnits().forEach(u => { allow[u.id] = true; });
    const byId: Record<string, PlacedUnit> = {};
    activeUnits().forEach(u => {
      const s = (st.stars && st.stars[u.id]) || 0;
      if (s > 0)
        byId[u.id] = { id: u.id, pos: [0, 0], stars: s };
    });
    (placed || []).forEach(p => {
      if (!p || !allow[p.id])
        return;

      const s = p.stars || (st.stars && st.stars[p.id]) || 1;
      byId[p.id] = Object.assign({ id: p.id, pos: [0, 0] as PosCoord }, byId[p.id] || {}, p, { stars: s });
    });
    return Object
      .keys(byId)
      .map(id => byId[id]);
  }

  autoPlace(placed: PlacedUnit[], id: string, stars: number, st: CoachState | null | undefined): PlacedUnit[] {
    const s = stars === 0
      ? 1
      : stars;
    const next = placed.filter(p => p.id !== id);
    next.push({ id: id, pos: [0, 0], stars: s });
    let st2 = st;

    if (st) {
      const starMap = Object.assign({}, st.stars || {});
      starMap[id] = s;
      st2 = Object.assign({}, st, { stars: starMap });
    }

    return suggestPositions(next, st2);
  }

  /**
   * Fill empty board slots with owned ideal units from suggestPositions.
   * When under cap, apply the full UPDATE layout (add missing ideals + rearrange to ideals).
   * When already at/over cap, leave placement unchanged.
   */
  fillEmptyFromSuggest(placed: PlacedUnit[], st: CoachState): PlacedUnit[] {
    const cur = (placed || []).slice();
    const cap = boardCap(st);
    return (cur.length >= cap)
      ? cur
      : suggestPositions(cur, st);
  }

  migratePlaced(stars: StarMap, eclipse: EclipsePlan, st: Partial<CoachState> | null | undefined): PlacedUnit[] {
    const base = Object.assign({ level: "10", gear: emptyGear(), loot: [] as Equip[] }, st || {}, { stars: stars }) as CoachState;
    let placed: PlacedUnit[] = [];
    activeUnits().forEach(u => {
      if ((stars[u.id] || 0) > 0)
        placed = autoPlace(placed, u.id, stars[u.id], base);
    });
    return placed;
  }

  tacticianCount(st: CoachState): number {
    const ids: Record<string, number> = { tcrown: 1, tcape: 1, tshield: 1 };
    let n = 0;
    activeUnits().forEach(u => {
      worn(st, u.id).forEach(e => {
        if (e && e.kind === "item" && ids[e.id])
          n += 1;
      });
    });
    (st.loot || []).forEach(e => {
      if (e && e.kind === "item" && ids[e.id])
        n += 1;
    });
    return n;
  }

  /** Board size: min(level, 10) plus +1 per worn/bench Tactician, capped at hex count. */
  boardCap(st: CoachState | number): number {
    const hexMax = BOARD_ROWS * BOARD_COLS;
    const level = typeof st === "number"
      ? st
      : Math.min(10, Math.max(3, num(st && st.level, 3)));
    const bonus = typeof st === "number"
      ? 0
      : tacticianCount(st);
    return Math.min(hexMax, Math.min(10, Math.max(3, level)) + bonus);
  }
}
