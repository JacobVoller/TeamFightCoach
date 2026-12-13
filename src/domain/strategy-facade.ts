/**
 * IStrategy facade over legacy StrategyDef pipeline.
 * recommend() is a pure function of GameState (no DOM / clock / Math.random).
 * Tie-breaks remain those documented on each concrete strategy.
 */
class StrategyFacade implements IStrategy {

  id: StrategyId;
  name: string;
  setId: SetId;
  questUnitIds: UnitId[];
  private def: StrategyDef;

  constructor(setId: SetId, def: StrategyDef, questUnitIds?: UnitId[]) {
    this.setId = setId;
    this.id = def.id;
    this.name = def.name;
    this.def = def;
    this.questUnitIds = questUnitIds || [];
  }

  targetUnits(_state: GameState): StrategyTargetUnit[] {
    const order = this
      .def
      .rankOrder || this
      .def
      .itemPrio || [];
    return order.map((unitId) => {
      const u = UNIT[unitId];
      const best = ((u && u.ranked) || []).slice(0, 3);
      return { unitId: unitId, bestItems: best };
    });
  }

  /**
   * Deterministic recommendations for `state`.
   * Does not mutate `state`. Uses this injected strategy only — never applyActiveFromState
   * or activeStrategy(). May flip activeSetId so activeUnits() matches state.setId.
   */
  recommend(state: GameState): PlayerRecommendations {
    const st = gameStateFactory.toCoachState(state);
    // Roster helpers (activeUnits) key off the active set id, not the strategy.
    ensureActiveSetId(state.setId);

    const focus = this
      .def
      .decide(st);
    const built = this
      .def
      .suggestBuilds(st, focus.eclipse);
    const spots = this
      .def
      .placementNotes(st.placed, st);
    const mistakes = this
      .def
      .itemNotes(st);
    // Shared slot rule: no PLACE / COMBINE / MOVE onto a unit with no free slot (replayed in batch order).
    let raw = actionCapacity.guard(st, focus, built, this
      .def
      .suggestedActions(st, focus, spots, mistakes, built) || [], this.def);
    // Shared craft rule: a COMBINE that pulls a component off another unit is preceded by "REMOVE <component> from <unit>".
    raw = craftRemoval.annotate(st, built, raw);
    // Set-level Preferred components tip (formerly SetRegistry.suggestedActions wrapper).
    const tip = preferredComponentsLine(st, this.def);

    if (tip) {
      let why: string | null = null;

      if (this
        .def
        .id === "hyperpop-reroll" && typeof coachFormatter !== "undefined") {
        const ranked = hyperpopComponentPicksPolicy.rank(st);
        why = ranked
          .picks
          .length
          ? coachFormatter.formatHyperpopComponentPickWhy(ranked.picks[0])
          : null;
      }

      const row: SuggestedAction = { text: tip, craft: null, place: null, move: null, why: why };
      const withoutDup = raw.filter((a) => !isPreferredComponentsTip(String(a.text || "")));
      raw = [row].concat(withoutDup);
    }

    const classified = raw.map((a) => this.classify(a));
    const actions = classified.filter((a) => a.kind !== "order" && a.kind !== "strategy");
    const order = classified.filter((a) => a.kind === "order");
    const strategyNotes = classified.filter((a) => a.kind === "strategy");

    return {
      actions: actions,
      order: order,
      strategyNotes: strategyNotes,
      displayActions: classified,
      positioning: (spots.notes || []).map((n) => String(n)),
      traits: (focus.traits || []).slice(),
      focusAction: String(focus.action || ""),
      eclipse: focus.eclipse,
      builds: built,
      itemNotes: mistakes || [],
      placementBad: Object.assign({}, spots.bad || {})
    };
  }

  /** Map legacy SuggestedAction → RecommendedAction using the same section rules as the view. */
  classify(a: SuggestedAction): RecommendedAction {
    const text = String(a.text || "");
    let kind: RecommendedActionKind = "other";
    if (/^ORDER:/i.test(text))
      kind = "order";
    else if (/^STRATEGY:/i.test(text) || /^Preferred components\b/i.test(text))
      kind = "strategy";
    else if (/^PLACE .+ on the board$/.test(text))
      kind = "board";
    else if (/^PLACE\b/.test(text))
      kind = "place";
    else if (/^MOVE .+ off /.test(text) || (a.move && a
      .move
      .kind === "item"))
      kind = "move";
    else if (/^HOLD\b/.test(text))
      kind = "hold";
    else if (/^BUY XP\b/.test(text))
      kind = "buyXp";
    else if (/^ROLL\b/.test(text))
      kind = "roll";
    else if (/^LEVEL\b/.test(text))
      kind = "level";
    else if (/^COMBINE\b/.test(text))
      kind = "combine";
    else if (/^SAVE\b/.test(text))
      kind = "save";
    else if (/^MOVE .+ to (the )?(front|back) row/.test(text) || /^MOVE .+ to row \d/.test(text) || /^BENCH\b/.test(text))
      kind = "board";

    const place = a.place || null;
    const move = a.move || null;
    const reason = inferReasonFromSuggested(a, kind);
    const rec: RecommendedAction = {
      kind: kind,
      reasonCode: reason.reasonCode,
      params: reason.params,
      whyCode: reason.whyCode,
      whyParams: reason.whyParams,
      unit: place && place.unit
        ? place.unit
        : (move && "from" in move
          ? String((move as { from?: string }).from || "")
          : undefined) || undefined,
      item: move && "item" in move
        ? String((move as { item?: string }).item || "")
        : undefined,
      comp: place && place.comp
        ? place.comp
        : undefined,
      from: place && place.from
        ? place.from
        : (move && "from" in move
          ? String((move as { from?: string }).from || "")
          : undefined),
      to: move && "to" in move
        ? ((move as { to?: string | null }).to ?? null)
        : undefined,
      craft: a.craft == null
        ? null
        : a.craft,
      place: place,
      move: move
    };
    return rec;
  }

}

/** Ensure activeUnits()/activeTraits() see this set; does not change activeStrategyId. */
function ensureActiveSetId(setId: SetId): void {
  const id = String(setId || "");
  if (!id)
    return;

  const setDef = findSet(id);
  if (!setDef)
    return;

  // Direct set-id write: avoid setActiveSet() which also rewrites activeStrategyId.
  coach
    .sets
    .activeSetId = setDef.id;
}

/** Optional custom IStrategy constructors registered via registerStrategyInstance. */
const strategyInstanceFactories: Record<string, (setId: SetId, def: StrategyDef) => IStrategy> = {};

function registerStrategyInstance(
  strategyId: StrategyId,
  factory: (setId: SetId, def: StrategyDef) => IStrategy
): void {
  strategyInstanceFactories[String(strategyId || "")] = factory;
}

/** Build IStrategy facades for every registered strategy on a set. */
function strategiesForSetId(setId: SetId): IStrategy[] {
  const defs = strategiesForSet(setId) || [];
  return defs.map((d) => {
    const custom = strategyInstanceFactories[d.id];
    return (custom)
      ? custom(setId, d)
      : new StrategyFacade(setId, d, []);
  });
}

/** Resolve IStrategy by set + strategy id (default = strategies[0]). */
function resolveStrategy(setId: SetId, strategyId: StrategyId | "" | null | undefined): IStrategy {
  const list = strategiesForSetId(setId);
  if (!list.length)
    throw new Error(`No strategies registered for set ${setId}`);

  const want = String(strategyId || "");
  if (!want || want === "default")
    return list[0];

  for (let i = 0; i < list.length; i++) {
    if (list[i].id === want)
      return list[i];
  }
  return list[0];
}
