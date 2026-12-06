/**
 * GameState factory: validate + adapt to/from legacy CoachState.
 * Immutable snapshots (readonly fields via Object.freeze on returned objects).
 */
class GameStateFactory {

  /** Build a validated GameState from a legacy CoachState (or partial). */
  fromCoachState(st: CoachState): GameState {
    const setId = String(st.set || "");
    const strategyId = String(st.strategy || "");
    const level = Math.floor(num(st.level, 1));
    const xp = Math.floor(num(st.xp, 0));
    const gold = Math.floor(num(st.gold, 0));
    const hp = Math.floor(num(st.hp, HP_FULL));
    const players = Math.floor(num(st.players, 8));
    const reforger = Math.floor(num(st.reforger, 0));
    const stage = String(st.stage || "2-1");

    if (level < 1 || level > 10)
      throw new Error(`GameState: level must be 1–10 (got ${level})`);

    if (gold < 0)
      throw new Error(`GameState: gold must be ≥ 0 (got ${gold})`);

    if (hp < 0)
      throw new Error(`GameState: hp must be ≥ 0 (got ${hp})`);

    if (xp < 0)
      throw new Error(`GameState: xp must be ≥ 0 (got ${xp})`);

    if (reforger < 0)
      throw new Error(`GameState: reforger must be ≥ 0 (got ${reforger})`);

    const gear = sanitizeGear(st.gear, st.placed);
    Object
      .keys(gear)
      .forEach((uid) => {
      const row = gear[uid] || [];
      const filled = row
        .filter((e) => !!e)
        .length;
      if (filled > 3)
        throw new Error(`GameState: unit ${uid} holds more than 3 items`);
    });

    const gs: GameState = {
      setId: setId,
      strategyId: strategyId,
      stage: stage,
      level: level,
      xp: xp,
      gold: gold,
      hp: hp,
      players: players,
      reforger: reforger,
      randomize: !!st.randomize,
      interestDisabled: !!st.interestDisabled,
      cheapLevels: !!st.cheapLevels,
      hideOptionalOrderSteps: !!st.hideOptionalOrderSteps,
      stars: Object.assign({}, sanitizeStars(st.stars)),
      extras: Object.assign({}, sanitizeExtras(st.extras)),
      comps: Object.assign({}, st.comps || emptyComps()),
      gear: gear,
      loot: sanitizeLoot(st.loot).map((e) => ({ kind: e.kind, id: e.id })),
      placed: sanitizePlaced(st.placed).map((p) => ({
        id: p.id,
        pos: [p.pos[0], p.pos[1]] as PosCoord,
        stars: p.stars
      }))
    };
    return this.freeze(gs);
  }

  /** Convert GameState back to mutable CoachState for legacy pipeline / UI. */
  toCoachState(gs: GameState): CoachState {
    return {
      set: gs.setId,
      strategy: gs.strategyId,
      stage: gs.stage,
      level: String(gs.level),
      xp: String(gs.xp),
      gold: String(gs.gold),
      hp: String(gs.hp),
      players: String(gs.players),
      reforger: String(gs.reforger),
      randomize: gs.randomize,
      interestDisabled: gs.interestDisabled,
      cheapLevels: gs.cheapLevels,
      hideOptionalOrderSteps: gs.hideOptionalOrderSteps,
      stars: Object.assign({}, gs.stars),
      extras: Object.assign({}, gs.extras),
      comps: Object.assign({}, gs.comps),
      gear: sanitizeGear(gs.gear as GearTable, gs.placed as PlacedUnit[]),
      loot: (gs.loot || []).map((e) => ({ kind: e.kind, id: e.id })),
      placed: (gs.placed || []).map((p) => ({
        id: p.id,
        pos: [p.pos[0], p.pos[1]] as PosCoord,
        stars: p.stars
      }))
    };
  }

  /** Deep-freeze a GameState (tests may call this to assert recommend purity). */
  freeze(gs: GameState): GameState {
    Object.freeze(gs.stars);
    Object.freeze(gs.extras);
    Object.freeze(gs.comps);
    Object
      .keys(gs.gear || {})
      .forEach((k) => { Object.freeze((gs.gear as GearTable)[k]); });
    Object.freeze(gs.gear);
    Object.freeze(gs.loot);
    (gs.placed || []).forEach((p) => {
      Object.freeze(p.pos);
      Object.freeze(p);
    });
    Object.freeze(gs.placed);
    return Object.freeze(gs);
  }

  /** Shallow mutable copy used inside applyEvent before re-validation. */
  cloneMutable(gs: GameState): CoachState {
    return this.toCoachState(gs);
  }
}

var gameStateFactory = new GameStateFactory();
