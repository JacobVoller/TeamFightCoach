/* Set registry, active set/strategy, unit roster helpers. */
class SetRegistry {

  /* Sets own strategies. registerSet() then registerStrategy(setId, def).
     Required strategy fields: id, name, rankOrder, decide, suggestBuilds, placementNotes,
     itemNotes, suggestedActions, suggestPositions, eclipsePlan, hasLunarEmblem, relocateDest. */
  SETS: SetDef[] = [];
  activeSetId = "";
  activeStrategyId = "";
  /** Union of every registered set's units (stable keys for stars/gear). */
  allKnownUnits(): UnitDef[] {
    const seen: Record<string, boolean> = {};
    const out: UnitDef[] = [];
    const add = function(u: UnitDef): void {
      if (!u || !u.id || seen[u.id]) return;
      seen[u.id] = true;
      out.push(u);
    }
    this.SETS.forEach((s) => {
      (s.units || []).forEach(add);
    });
    return out;
  }

  /** Active set's roster; empty when no set is active. */
  activeUnits(): UnitDef[] {
    const setDef = activeSet();
    if (!setDef) return [];
    return (setDef.units || []).slice();
  }

  /** Active set trait catalog; empty when no set is active. */
  activeTraits(): SetTraitDef[] {
    const setDef = activeSet();
    if (!setDef) return [];
    return (setDef.traits || []).slice();
  }

  /** Name → color map for the active set's traits. */
  activeTraitColors(): Record<string, string> {
    const out: Record<string, string> = {};
    this.activeTraits().forEach((t) => {
      if (t && t.name && t.color) out[t.name] = t.color;
    });
    return out;
  }

  /** Unit ids that unlock a named trait on the active set. */
  traitUnitIds(name: string): string[] {
    const want = String(name || "");
    const row = this.activeTraits().filter((t) => t.name === want)[0];
    return row ? row.ids.slice() : [];
  }

  emptyStoreOrders(): SetStoreOrders {
    return { items: [], comps: [], specialComps: [], specialItems: [], emblems: [] };
  }

  /** Active set store strip orders; empty defaults when no set. */
  activeStoreOrders(): SetStoreOrders {
    const setDef = activeSet();
    if (!setDef || !setDef.store) return this.emptyStoreOrders();
    const s = setDef.store;
    return {
      items: (s.items || []).slice(),
      comps: (s.comps || []).slice(),
      specialComps: (s.specialComps || []).slice(),
      specialItems: (s.specialItems || []).slice(),
      emblems: (s.emblems || []).slice()
    };
  }

  findSet(id: string): SetDef | null {
    for (let i = 0; i < this.SETS.length; i++) {
      if (this.SETS[i].id === id) return this.SETS[i];
    }
    return null;
  }

  latestSet(): SetDef | null {
    if (!this.SETS.length) return null;
    let best = this.SETS[0];
    for (let i = 1; i < this.SETS.length; i++) {
      if (this.SETS[i].number > best.number) best = this.SETS[i];
    }
    return best;
  }

  strategiesForSet(setId: string): StrategyDef[] {
    const s = findSet(setId);
    return s ? s.strategies.slice() : [];
  }

  allSets(): SetDef[] {
    return this.SETS.slice();
  }

  /** Migrate legacy combined ids like "set18-eclipse" → { set: "set18", strategy: "eclipse" }. */
  migrateLegacyStrategyId(raw: string): { set: string; strategy: string } | null {
    const id = String(raw || "");
    if (!id) return null;
    const m = /^set(\d+)-(.+)$/.exec(id);
    if (!m) return null;
    return { set: `set${  m[1]}`, strategy: m[2] };
  }

  resolveSetAndStrategy(setId: string, strategyId: string): { set: string; strategy: string } {
    let set = String(setId || "");
    let strategy = String(strategyId || "");
    const legacy = migrateLegacyStrategyId(strategy);
    if (legacy) {
      if (!set) set = legacy.set;
      strategy = legacy.strategy;
    }
    // Pre-set-field saves: strategy "eclipse" with empty set → Set 18 Eclipse.
    if (!set && strategy === "eclipse") set = "set18";
    let setDef = set ? findSet(set) : null;
    if (!setDef) {
      setDef = latestSet();
      set = setDef ? setDef.id : "";
    }
    if (!setDef) return { set: "", strategy: "" };
    const list = setDef.strategies;
    // Legacy Set 19 id "default" → Hyperpop Reroll
    if (strategy === "default" && setDef.id === "set19") strategy = "hyperpop-reroll";
    let strat = strategy ? list.filter((s) => s.id === strategy)[0] : null;
    if (!strat) strat = list[0] || null;
    return { set: setDef.id, strategy: strat ? strat.id : "" };
  }

  /** Resolve strategy from coach state without mutating active globals. */
  strategyFor(st: Pick<CoachState, "set" | "strategy"> | null | undefined): StrategyDef | null {
    if (!st) return activeStrategy();
    const r = resolveSetAndStrategy(st.set, st.strategy);
    const setDef = findSet(r.set);
    if (!setDef) return null;
    return setDef.strategies.filter((s) => s.id === r.strategy)[0] || setDef.strategies[0] || null;
  }

  applyActiveFromState(st: Pick<CoachState, "set" | "strategy">): void {
    const r = resolveSetAndStrategy(st.set, st.strategy);
    this.activeSetId = r.set;
    this.activeStrategyId = r.strategy;
  }

  registerSet(def: Omit<SetDef, "strategies" | "units" | "traits" | "store"> & {
    strategies?: StrategyDef[];
    units?: UnitDef[];
    traits?: SetTraitDef[];
    store?: SetStoreOrders;
  }): void {
    if (!def || !def.id || !(def.number > 0)) return;
    const units = Array.isArray(def.units) ? def.units.slice() : undefined;
    const traits = Array.isArray(def.traits) ? def.traits.map((t) => ({
      name: t.name,
      ids: (t.ids || []).slice(),
      color: t.color
    })) : undefined;
    const store = def.store ? {
      items: (def.store.items || []).slice(),
      comps: (def.store.comps || []).slice(),
      specialComps: (def.store.specialComps || []).slice(),
      specialItems: (def.store.specialItems || []).slice(),
      emblems: (def.store.emblems || []).slice()
    } : undefined;
    if (units) {
      units.forEach((u) => {
        if (!u || !u.id) return;
        UNIT[u.id] = u;
      });
    }
    const existing = findSet(def.id);
    if (existing) {
      existing.number = def.number;
      existing.name = def.name || existing.name;
      if (units) existing.units = units;
      if (traits) existing.traits = traits;
      if (store) existing.store = store;
      return;
    }
    const row: SetDef = {
      id: def.id,
      number: def.number,
      name: def.name || def.id,
      units: units || [],
      traits: traits || [],
      store: store || this.emptyStoreOrders(),
      strategies: Array.isArray(def.strategies) ? def.strategies.slice() : []
    };
    this.SETS.push(row);
    this.SETS.sort((a, b) => a.number - b.number);
  }

  registerStrategy(setId: string, def: StrategyDef): void {
    if (!def || !def.id || typeof def.decide !== "function") return;
    let setDef = findSet(setId);
    if (!setDef) {
      const m = /^set(\d+)$/.exec(String(setId || ""));
      registerSet({
        id: setId,
        number: m ? Number(m[1]) : this.SETS.length + 1,
        name: setId,
        units: [],
        traits: [],
        store: this.emptyStoreOrders()
      });
      setDef = findSet(setId);
    }
    if (!setDef) return;
    for (let i = 0; i < setDef.strategies.length; i++) {
      if (setDef.strategies[i].id === def.id) {
        setDef.strategies[i] = def;
        return;
      }
    }
    setDef.strategies.push(def);
  }

  setActiveSet(id: string): SetDef | null {
    if (!id) {
      this.activeSetId = "";
      this.activeStrategyId = "";
      return null;
    }
    const setDef = findSet(id);
    if (!setDef) return activeSet();
    this.activeSetId = setDef.id;
    const keep = setDef.strategies.filter((s) => s.id === this.activeStrategyId)[0];
    this.activeStrategyId = keep ? keep.id : (setDef.strategies[0] ? setDef.strategies[0].id : "");
    return setDef;
  }

  setActiveStrategy(id: string): StrategyDef | null {
    const setDef = activeSet();
    if (!setDef) return null;
    for (let i = 0; i < setDef.strategies.length; i++) {
      if (setDef.strategies[i].id === id) { this.activeStrategyId = id; return setDef.strategies[i]; }
    }
    return activeStrategy();
  }

  activeSet(): SetDef | null {
    return findSet(this.activeSetId);
  }

  activeStrategy(): StrategyDef | null {
    const setDef = activeSet();
    if (!setDef) return null;
    for (let i = 0; i < setDef.strategies.length; i++) {
      if (setDef.strategies[i].id === this.activeStrategyId) return setDef.strategies[i];
    }
    return setDef.strategies[0] || null;
  }

  emptyDecide(): DecideResult {
    return { action: "", reasons: [], eclipse: null, traits: [] };
  }

  emptyPlacement(): PlacementNotes {
    return { notes: [], bad: {} };
  }

  emptyBuilds(): SuggestBuildsResult {
    return { builds: [], places: [], pickLine: null };
  }

  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const s = st ? this.strategyFor(st) : activeStrategy();
    return s ? s.suggestPositions(placed, st) : (placed || []).slice();
  }

  placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes {
    const s = typeof st === "object" && st ? this.strategyFor(st) : activeStrategy();
    return s ? s.placementNotes(placed, st) : emptyPlacement();
  }

  itemNotes(st: CoachState): CoachNote[] {
    const s = this.strategyFor(st);
    return s ? s.itemNotes(st) : [];
  }

  decide(st: CoachState): DecideResult {
    const s = this.strategyFor(st);
    return s ? s.decide(st) : emptyDecide();
  }

  suggestBuilds(st: CoachState, eclipse: EclipsePlan): SuggestBuildsResult {
    const s = this.strategyFor(st);
    return s ? s.suggestBuilds(st, eclipse) : emptyBuilds();
  }

  suggestedActions(st: CoachState, focus: DecideResult, spots: PlacementNotes, mistakes: CoachNote[], built: SuggestBuildsResult): SuggestedAction[] {
    const s = this.strategyFor(st);
    return s ? s.suggestedActions(st, focus, spots, mistakes, built) : [];
  }

  eclipsePlan(owned: string[], spat: number, tear: number, stage: string, emblemWorn: boolean): EclipsePlan {
    const s = activeStrategy();
    return s ? s.eclipsePlan(owned, spat, tear, stage, emblemWorn) : null;
  }

  hasLunarEmblem(st: CoachState): boolean {
    const s = this.strategyFor(st);
    return s ? s.hasLunarEmblem(st) : false;
  }

  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    const s = this.strategyFor(st);
    return s ? s.relocateDest(st, it, fromId, eclipse, claimed) : null;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    const s = this.strategyFor(st);
    return s && typeof s.itemDest === "function" ? s.itemDest(it, fromId, st, eclipse, claimed) : null;
  }
}
