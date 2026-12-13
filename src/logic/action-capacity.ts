/* ActionCapacity — shared ACTIONS slot guard for EVERY set and strategy (req/site-requirements.md "Slot capacity rule").
   A unit holds at most GEAR_SLOTS (3) pieces. Completed items, emblems, artifacts and components all take a slot;
   Thief's Gloves takes all three. The one exception is a component that merges with a worn component (or a COMBINE whose
   components are worn on the target): that frees the slot it needs.

   suggestedActions are replayed in order against the real bench / gear state (the replay uses the same engine functions the
   buttons use: craftResult, craftWornIncomingResult, ...), so an action that runs after an earlier PLACE / COMBINE / MOVE in the
   same batch has already filled the unit is caught here. A refused action is
     1. rerouted: a completed item / emblem from the bench goes to the strategy's own `itemDest` when that unit has room;
     2. otherwise replaced by a STRATEGY `HOLD …` line that says what is held and which unit is full (never a clickable
        MOVE: making room by moving an item off a unit needs a Reforger and is the player's call).
   Actions the replay cannot judge (no payload, missing source) pass through untouched. Pure: never mutates `st` or `built`. */
class ActionCapacity {

  /** Apply the slot rule to a strategy's batch. `strat` supplies `itemDest` for rerouting (optional). */
  guard(st: CoachState, focus: DecideResult | null | undefined, built: SuggestBuildsResult | null | undefined, actions: SuggestedAction[], strat: StrategyDef | null | undefined): SuggestedAction[] {
    const sim = this.begin(st);
    const taken: Record<string, boolean> = {};
    actions.forEach((a) => { taken[this.key(a.text)] = true; });
    const out: SuggestedAction[] = [];
    actions.forEach((a) => {
      const step = this.replay(sim, a, built);

      if (step.verdict !== "full") {
        out.push(a);
        return;
      }

      const alt = this.reroute(sim, a, step, focus, strat);

      if (alt) {
        out.push(alt);
        return;
      }

      const hold = step.hold;

      if (hold && !taken[this.key(hold.text)]) {
        taken[this.key(hold.text)] = true;
        out.push(hold);
      }

    });
    return out;
  }

  key(text: string | null | undefined): string {
    return String(text || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  begin(st: CoachState): CapacitySim {
    const next = Object.assign({}, st, { comps: Object.assign({}, st.comps || {}), gear: sanitizeGear(st.gear) });
    return { st: next, loot: sanitizeLoot(st.loot), used: {} };
  }

  step(verdict: CapacityVerdict): CapacityStep {
    return { verdict: verdict, unitId: "", hold: null, loot: null };
  }

  /** "Ziggs is full (3/3)". */
  fullWhy(sim: CapacitySim, unitId: string): string {
    const u = UNIT[unitId];
    const name = u
      ? u.name
      : unitId;
    return holdsTg(sim.st, unitId)
      ? `${name} holds Thief's Gloves (all ${GEAR_SLOTS} slots)`
      : `${name} is full (${worn(sim.st, unitId).length}/${GEAR_SLOTS})`;
  }

  holdLine(text: string, why: string): SuggestedAction {
    return { text: text, craft: null, place: null, move: null, why: why };
  }

  /** Replay one action. Mutates `sim` only when the action fits. */
  replay(sim: CapacitySim, a: SuggestedAction, built: SuggestBuildsResult | null | undefined): CapacityStep {

    if (a.craft != null) {
      const b = built && built.builds
        ? built.builds[a.craft]
        : null;
      return b
        ? this.replayCraft(sim, b)
        : this.step("skip");
    }

    return (a.place)
      ? this.replayPlace(sim, a.place)
      : a.move
      ? this.replayMove(sim, a.move)
      : this.step("skip");
  }

  /** Components the recipe needs are still reachable (bench or worn anywhere). */
  canSupply(sim: CapacitySim, a: string, b: string): boolean {
    const need: CompBag = {};
    need[a] = (need[a] || 0) + 1;
    need[b] = (need[b] || 0) + 1;
    return Object
      .keys(need)
      .every((id) => {
      let have = sim.st.comps[id] || 0;
      activeUnits().forEach((u) => {
        have += worn(sim.st, u.id)
          .filter((e) => e.kind === "comp" && e.id === id)
          .length;
      });
      return have >= need[id];
    });
  }

  replayCraft(sim: CapacitySim, b: BuildRow): CapacityStep {
    if (!b.item || !b.unit || !sim.st.gear[b.unit])
      return this.step("skip");

    const r = craftResult(sim.st, b.item, b.unit, b.off || null);

    if (r) {
      sim.st = Object.assign({}, sim.st, { comps: r.comps, gear: r.gear });
      return this.step("ok");
    }

    const rec = recipeOf(b.item);
    const noRoom = freeSlots(sim.st, b.unit) <= 0 || (b
      .item
      .id === "tg" && worn(sim.st, b.unit).length > 0);
    if (!rec || !noRoom || !this.canSupply(sim, rec.a, rec.b))
      return this.step("skip");

    const out = this.step("full");
    out.unitId = b.unit;
    out.hold = this.holdLine(
      holdRecipeLine(rec.a, rec.b, b
        .item
        .id),
      `${this.fullWhy(sim, b.unit)} — no slot for ${b
        .item
        .name}`
    );
    return out;
  }

  /** Same refusal rules as the Move / bench-drop code in app.ts (canAcceptItem). */
  itemFits(sim: CapacitySim, unitId: string, eq: Equip): CapacityVerdict {
    const row = sim.st.gear[unitId];
    if (!row || !(sim.st.stars[unitId] > 0))
      return "skip";

    if (eq.id === "tg") {
      return row.some(Boolean)
        ? "full"
        : "ok";
    }

    if (holdsTg(sim.st, unitId))
      return "full";

    const it = ITEM[eq.id];
    const alreadyWorn = row.some((e) => !!e && e.id === eq.id);
    return (it && it.emblem && alreadyWorn)
      ? "skip"
      : row.indexOf(null) >= 0
      ? "ok"
      : "full";
  }

  putIn(sim: CapacitySim, unitId: string, eq: Equip): void {
    const row = sim.st.gear[unitId];
    const i = row.indexOf(null);
    if (i >= 0)
      row[i] = { kind: eq.kind, id: eq.id };
  }

  /**
   * Component arriving on `unitId` from the bench (default), the loot strip (`fromLoot`) or another unit's slot (`fromId`):
   * it merges with a worn partner when one exists, otherwise it needs a free slot.
   */
  placeComp(sim: CapacitySim, compId: string, unitId: string, fromId: string | null | undefined, fromLoot: boolean): CapacityStep {
    const row = sim.st.gear[unitId];
    if (!row || !(sim.st.stars[unitId] > 0) || fromId === unitId)
      return this.step("skip");

    const src = fromId
      ? sim.st.gear[fromId]
      : null;
    const si = src
      ? src.findIndex((e) => !!e && e.kind === "comp" && e.id === compId)
      : -1;
    const sourced = fromId
      ? si >= 0
      : fromLoot || (sim.st.comps[compId] || 0) > 0;
    if (!sourced)
      return this.step("skip");

    const crafted = craftWornIncomingResult(sim.st, unitId, compId, null);

    if (!crafted && (holdsTg(sim.st, unitId) || row.indexOf(null) < 0)) {
      const out = this.step("full");
      out.unitId = unitId;
      out.hold = this.holdLine(`HOLD ${compFull(compId)} on bench`, this.fullWhy(sim, unitId));
      return out;
    }

    const comps = Object.assign({}, sim
      .st
      .comps);
    const gear = crafted
      ? crafted.gear
      : sim
        .st
        .gear;
    if (!fromId && !fromLoot)
      comps[compId] = Math.max(0, (comps[compId] || 0) - 1);

    if (fromId && gear[fromId])
      gear[fromId][si] = null;

    sim.st = Object.assign({}, sim.st, { comps: comps, gear: gear });
    if (!crafted)
      this.putIn(sim, unitId, { kind: "comp", id: compId });

    return this.step("ok");
  }

  replayPlace(sim: CapacitySim, p: PlaceAction): CapacityStep {
    if (p.comp)
      return this.placeComp(sim, p.comp, p.unit, p.from, false);

    if (p.loot == null || sim.used[p.loot])
      return this.step("skip");

    const eq = sim.loot[p.loot];
    if (!eq || !sim.st.gear[p.unit])
      return this.step("skip");

    if (eq.kind === "comp") {
      const res = this.placeComp(sim, eq.id, p.unit, null, true);
      sim.used[p.loot] = res.verdict === "ok";
      return res;
    }

    const verdict = this.itemFits(sim, p.unit, eq);

    if (verdict === "full") {
      const out = this.step("full");
      out.unitId = p.unit;
      out.loot = eq;
      out.hold = this.holdLine(
        `HOLD ${ITEM[eq.id]
          ? ITEM[eq.id].name
          : eq.id} on bench`,
        this.fullWhy(sim, p.unit)
      );
      return out;
    }

    if (verdict === "ok") {
      this.putIn(sim, p.unit, eq);
      sim.used[p.loot] = true;
    }

    return this.step(verdict);
  }

  /** One MOVE hop (worn piece → unit or bench). */
  hop(sim: CapacitySim, fromId: string, toId: string | null, itemId: string): CapacityVerdict {
    const row = sim.st.gear[fromId];
    const si = row
      ? row.findIndex((e) => !!e && e.id === itemId)
      : -1;
    if (!row || si < 0 || toId === fromId)
      return "skip";

    const eq = row[si] as Equip;

    if (toId == null) {
      row[si] = null;
      return "ok";
    }

    const verdict = this.itemFits(sim, toId, eq);
    if (verdict !== "ok")
      return verdict;

    row[si] = null;
    this.putIn(sim, toId, eq);
    return "ok";
  }

  moveHops(sim: CapacitySim, m: MoveAction): MoveStep[] {
    const hops: MoveStep[] = [];
    if (m.kind === "item")
      hops.push({ kind: "item", from: m.from, to: m.to, item: m.item });

    if (m.kind === "extras") {
      for (let i = 0; i < Math.max(1, Number(m.count) || 1); i++)
        hops.push({ kind: "item", from: m.from, to: m.to, item: m.item });
    }

    if (m.kind === "steps")
      return m
        .steps
        .slice();

    if (m.kind === "tank") {
      worn(sim.st, m.from).forEach((e) => {
        const it = e.kind === "item"
          ? ITEM[e.id]
          : null;
        if (it && it.role === "TANK" && it.id !== "tg")
          hops.push({ kind: "item", from: m.from, to: m.to, item: it.id });
      });
    }

    return hops;
  }

  replayMove(sim: CapacitySim, m: MoveAction): CapacityStep {
    const hops = this.moveHops(sim, m);
    if (!hops.length)
      return this.step("skip");

    const trial: CapacitySim = { st: Object.assign({}, sim.st, { gear: sanitizeGear(sim
      .st
      .gear) }), loot: sim.loot, used: sim.used };
    const verdicts = hops.map((h) => this.hop(trial, h.from, h.to, h.item));

    if (verdicts.indexOf("ok") >= 0) {
      sim.st = trial.st;
      return this.step("ok");
    }

    const hit = verdicts.indexOf("full");
    if (hit < 0)
      return this.step("skip");

    const h = hops[hit];
    const it = ITEM[h.item];
    const from = UNIT[h.from];
    const out = this.step("full");
    out.unitId = h.to || "";
    out.hold = this.holdLine(
      `HOLD ${it
        ? it.name
        : h.item} on ${from
        ? from.name
        : h.from}`,
      this.fullWhy(sim, h.to || "")
    );
    return out;
  }

  /** A bench item / emblem whose chosen unit is full goes to the strategy's own next destination that still has room. */
  reroute(sim: CapacitySim, a: SuggestedAction, step: CapacityStep, focus: DecideResult | null | undefined, strat: StrategyDef | null | undefined): SuggestedAction | null {
    const eq = step.loot;
    const p = a.place;
    if (!eq || !p || p.loot == null)
      return null;

    if (!strat || typeof strat.itemDest !== "function")
      return null;

    const it = ITEM[eq.id];
    if (!it)
      return null;

    const claimed: ClaimMap = {};
    activeUnits().forEach((u) => {
      if (this.itemFits(sim, u.id, eq) !== "ok")
        claimed[u.id] = true;
    });
    const eclipse = focus
      ? focus.eclipse
      : null;
    const dest = strat.itemDest(it, null, sim.st, eclipse, claimed);
    if (!dest || dest === p.unit || !UNIT[dest] || this.itemFits(sim, dest, eq) !== "ok")
      return null;

    this.putIn(sim, dest, eq);
    sim.used[p.loot] = true;
    return {
      text: `PLACE ${it.name} on ${UNIT[dest].name}`,
      craft: null,
      place: { loot: p.loot, unit: dest },
      move: null,
      why: null
    };
  }
}
const actionCapacity = new ActionCapacity();
