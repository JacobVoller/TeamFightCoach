/** Merge on-board star levels into stars map (parity with syncBoard). */
function syncStarsFromPlaced(draft: CoachState): void {
  const stars = Object.assign(emptyStars(), draft.stars || {});
  (draft.placed || []).forEach((p) => {
    stars[p.id] = p.stars || 1;
  });
  draft.stars = stars;
}

/**
 * Set-independent game rules + pure applyEvent state transitions.
 * Stage/round skip (carousel / special) and HP-decrease advance live here.
 */
class GameEngine implements IGameEngine {

  /** Playable stages in advance order (same as UI INCREMENT). */
  playableStages(): StageId[] {
    const order: StageId[] = [];
    for (let s = STAGE_MIN; s <= STAGE_MAX; s++) {
      for (let r = ROUND_MIN; r <= ROUND_MAX; r++) {
        if (r === ROUND_CAROUSEL || r === ROUND_SPECIAL)
          continue;

        order.push(`${s}-${r}`);
      }
    }
    return order;
  }

  get stages(): readonly StageId[] {
    return typeof STAGES !== "undefined"
      ? STAGES.slice()
      : this.playableStages();
  }

  /** Interest: 1 gold per INTEREST_GOLD_PER held, max INTEREST_GOLD_MAX (TFT). */
  interestGold(gold: number): number {
    const g = Math.max(0, Math.floor(gold));
    return Math.min(INTEREST_GOLD_MAX, Math.floor(g / INTEREST_GOLD_PER));
  }

  /**
   * Normalize a stage/round selection: carousel and special rounds are
   * bumped to the next playable round (matches legacy UI select behavior).
   */
  normalizeStage(stage: StageId): StageId {
    const parts = String(stage)
      .split("-")
      .map((x) => parseInt(x, PARSE_INT_RADIX));
    if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1]))
      return stage;

    const s = parts[0];
    const r = parts[1];
    return (r === ROUND_CAROUSEL)
      ? `${s}-${ROUND_CAROUSEL + 1}`
      : (r === ROUND_SPECIAL)
      ? (s >= STAGE_MAX)
        ? `${STAGE_MAX}-${ROUND_LAST_PLAYABLE}`
        : `${s + 1}-${ROUND_MIN}`
      : `${s}-${r}`;
  }

  nextPlayableStage(stage: StageId): StageId | null {
    const order = this.playableStages();
    let i = order.indexOf(this.normalizeStage(stage));

    if (i < 0) {
      const parts = String(stage)
        .split("-")
        .map((x) => parseInt(x, PARSE_INT_RADIX));
      let bump = stage;

      if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
        for (let guard = 0; guard < STAGE_BUMP_GUARD && order.indexOf(bump) < 0; guard++) {
          let ss = parts[0];
          let rr = parts[1] + 1;

          if (rr > ROUND_MAX) {
            ss += 1;
            rr = ROUND_MIN;
          }

          bump = `${ss}-${rr}`;
          parts[0] = ss;
          parts[1] = rr;
        }
        i = order.indexOf(bump);
      }

    }

    return (i < 0 || i >= order.length - 1)
      ? null
      : order[i + 1];
  }

  /**
   * TFT: +XP_PER_ROUND at end of each round. Overflow past the current level's
   * XP bar levels up (xp -= cap, level++) until XP sits under the next bar.
   */
  applyRoundXp(draft: CoachState): void {
    let level = Math.min(LEVEL_MAX, Math.max(LEVEL_MIN, num(draft.level, 3)));
    let xp = Math.max(0, num(draft.xp, 0)) + XP_PER_ROUND;
    const cheap = !!draft.cheapLevels;
    let cap = xpCap(level, cheap);

    while (cap > 0 && xp >= cap && level < LEVEL_MAX) {
      xp -= cap;
      level += 1;
      cap = xpCap(level, cheap);
    }

    if (cap <= 0)
      xp = 0;

    draft.level = String(level);
    draft.xp = String(xp);
  }

  /**
   * Pure state transition. Never mutates `state`.
   * HP decrease auto-advances to the next playable stage/round and grants round XP.
   * StageIncrement advances one playable round and grants round XP.
   * HP increase and StageSet do not auto-advance or grant XP (StageSet still normalizes carousel/special).
   */
  applyEvent(state: GameState, event: GameEvent): GameState {
    const prevHp = state.hp;
    let draft = gameStateFactory.cloneMutable(state);

    switch (event.type) {
      case "HpChanged": {
        draft.hp = String(Math.max(0, Math.floor(event.hp)));
        const nextHp = Math.max(0, Math.floor(event.hp));

        if (nextHp < prevHp) {
          const advanced = this.nextPlayableStage(draft.stage);

          if (advanced) {
            draft.stage = advanced;
            this.applyRoundXp(draft);
          }

        }

        break;
      }
      case "GoldChanged":
        draft.gold = String(Math.max(0, Math.floor(event.gold)));
        break;
      case "XpChanged":
        draft.xp = String(Math.max(0, Math.floor(event.xp)));
        break;
      case "LevelChanged":
        draft.level = String(Math.min(LEVEL_MAX, Math.max(LEVEL_MIN, Math.floor(event.level))));
        break;
      case "PlayersChanged":
        draft.players = String(Math.min(PLAYERS_MAX, Math.max(PLAYERS_MIN, Math.floor(event.players))));
        break;
      case "ReforgerChanged":
        draft.reforger = String(Math.max(0, Math.floor(event.reforger)));
        break;
      case "StageSet":
        draft.stage = this.normalizeStage(String(event.stage));
        break;
      case "StageIncrement": {
        const advanced = this.nextPlayableStage(draft.stage);

        if (advanced) {
          draft.stage = advanced;
          this.applyRoundXp(draft);
        }

        break;
      }
      case "FlagChanged":
        draft[event.flag] = !!event.value;
        break;
      case "SetChanged":
        draft.set = event.setId;
        if (event.strategyId)
          draft.strategy = event.strategyId;

        break;
      case "StrategyChanged":
        draft.strategy = event.strategyId;
        break;
      case "StarsChanged":
        draft.stars = Object.assign({}, event.stars);
        break;
      case "ExtrasChanged":
        draft.extras = Object.assign({}, event.extras);
        break;
      case "CompsChanged":
        draft.comps = Object.assign({}, event.comps);
        break;
      case "GearChanged":
        draft.gear = event.gear;
        break;
      case "LootChanged":
        draft.loot = event
          .loot
          .slice();
        break;
      case "PlacedChanged":
        draft.placed = event
          .placed
          .slice();
        syncStarsFromPlaced(draft);
        break;
      case "UnitPlaced": {
        const placed = (draft.placed || []).filter((p) => p.id !== event.unitId);
        placed.push({ id: event.unitId, pos: [event.pos[0], event.pos[1]], stars: event.stars });
        draft.placed = placed;
        syncStarsFromPlaced(draft);
        break;
      }
      case "UnitMoved": {
        draft.placed = moveOrSwap(draft.placed || [], event.from, event.to);
        syncStarsFromPlaced(draft);
        break;
      }
      case "UnitRemoved":
        draft.placed = removeUnit(draft.placed || [], event.unitId);
        syncStarsFromPlaced(draft);
        break;
      case "UnitStarSet": {
        draft.stars = Object.assign({}, draft.stars, { [event.unitId]: event.stars });
        if (event.extras)
          draft.extras = Object.assign({}, event.extras);

        if (event.placed) {
          draft.placed = event
            .placed
            .map((p) => ({ id: p.id, pos: [p.pos[0], p.pos[1]] as PosCoord, stars: p.stars }));
          syncStarsFromPlaced(draft);
        }

        break;
      }
      case "ItemPlaced": {
        const row = (draft.gear[event.unitId] || [null, null, null]).slice() as (Equip | null)[];
        let slot = event.slot;
        if (slot == null || slot < 0 || slot > GEAR_SLOT_MAX)
          slot = row.indexOf(null);

        if (slot >= 0 && slot <= GEAR_SLOT_MAX) {
          row[slot] = { kind: event
            .equip
            .kind, id: event
            .equip
            .id };
          draft.gear = Object.assign({}, draft.gear, { [event.unitId]: row });
        }

        break;
      }
      case "ItemRemoved":
      case "ComponentRemoved": {
        const row = (draft.gear[event.unitId] || [null, null, null]).slice() as (Equip | null)[];
        if (event.slot >= 0 && event.slot <= GEAR_SLOT_MAX)
          row[event.slot] = null;

        draft.gear = Object.assign({}, draft.gear, { [event.unitId]: row });
        break;
      }
      case "ComponentPlaced": {
        const row = (draft.gear[event.unitId] || [null, null, null]).slice() as (Equip | null)[];
        let slot = event.slot;
        if (slot == null || slot < 0 || slot > GEAR_SLOT_MAX)
          slot = row.indexOf(null);

        if (slot >= 0 && slot <= GEAR_SLOT_MAX) {
          row[slot] = { kind: "comp", id: event.compId };
          draft.gear = Object.assign({}, draft.gear, { [event.unitId]: row });
        }

        break;
      }
      case "BenchChanged":
        if (event.comps)
          draft.comps = Object.assign({}, event.comps);

        if (event.loot)
          draft.loot = event
            .loot
            .map((e) => ({ kind: e.kind, id: e.id }));

        break;
      case "StateReplaced":
        return gameStateFactory.freeze(event.state);
      case "Reset": {
        const keepSet = event.keepSet !== false;
        const setId = keepSet
          ? state.setId
          : "";
        const strategyId = keepSet
          ? state.strategyId
          : "";
        draft = defaultState();
        if (setId)
          draft.set = setId;

        if (strategyId)
          draft.strategy = strategyId;

        break;
      }
      default:
        break;
    }

    this.recordAcquired(state, draft);
    return gameStateFactory.fromCoachState(draft);
  }

  /**
   * First-obtained tracking (opt-in via StrategyDef.tracksAcquisition). A unit whose stars go 0 → ≥1 gets
   * `acquired[id] = draft.stage` unless it already has an entry (first time in the game wins; RESET clears it).
   * No-op for strategies that do not opt in, so their state, saves and game files never gain the field.
   */
  recordAcquired(prev: GameState, draft: CoachState): void {
    const strat = coach
      .sets
      .strategyFor(draft);
    if (!strat || !strat.tracksAcquisition)
      return;

    const known = draft.acquired || {};
    const next: Record<string, string> = Object.assign({}, known);
    let changed = false;
    Object
      .keys(draft.stars || {})
      .forEach((id) => {

      const nowOwned = (draft.stars[id] || 0) > 0;
      const wasOwned = (prev.stars[id] || 0) > 0;

      if (nowOwned && !wasOwned && !known[id]) {
        next[id] = String(draft.stage);
        changed = true;
      }

    });
    if (changed)
      draft.acquired = next;
  }
}

var gameEngine = new GameEngine();
