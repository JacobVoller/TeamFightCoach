/* StrategyGuidance — shared STRATEGY panel lines for EVERY set and strategy (req/site-requirements.md "Strategy panel").

   After a strategy's own suggestedActions run (capacity guard and craft-removal annotate included), SetRegistry /
   StrategyFacade call `finalize`, which

     1. drops any legacy "Preferred components..." / "Need ..." line (safety net for stray producers),
     2. prepends GUIDANCE (recomputed from the live CoachState every call — no caching):
          - Components: up to 5 component ids, most valuable first
          - Items:      exactly 10 completed-item ids, best first (carousel / augment picks),
     3. turns `focus.play` into one PLAY line (merged by unit id, first reason wins),
     4. turns `focus.unlocks` into one "Unlock <Unit> <how>" line per hint, dropping every hint whose unit is owned,
     5. places the lines: GUIDANCE first, PLAY ahead of the first BUILD / STRATEGY: / PIVOT line, Unlock bullets right
        after PLAY (else after the last HOLD line, else right after GUIDANCE).

   The three line kinds are still `SuggestedAction.text` strings (everything downstream works on text). The ONE encoder
   and decoder live here (view and action-reason use the decoder; nobody regex-parses the prose anywhere else):

     GUIDANCE\n- Components: sword → gloves → bow\n- Items: ie → lw → db → ...
     PLAY\n- <unitId>: <reason>\n- <unitId>: <reason>
     Unlock <Unit name> <how>

   Strategy hooks (all optional): `guidanceNeeds` (missing items per holder, strategy holder priority order),
   `preferredComponentIds` (base component order), `DecideResult.play` / `DecideResult.unlocks`. The shared code never
   special-cases a strategy id. */
class StrategyGuidance {

  readonly COMPONENT_MAX = 5;
  readonly COMPONENT_BASE = 8;
  readonly ITEM_COUNT = 10;
  readonly BIS_TOP = 3;
  readonly RANK_DEPTH = 6;
  readonly OWNED_FACTOR = 2;
  readonly ARROW = " \u2192 ";
  readonly SUB_BULLET = "\n- ";

  /* ---------- encoder / decoder (the single authority for the three line texts) ---------- */

  encodeGuidance(g: GuidanceResult): string {
    const comps = g
      .components
      .length
      ? ` ${g
        .components
        .join(this.ARROW)}`
      : "";
    return `GUIDANCE${this.SUB_BULLET}Components:${comps}${this.SUB_BULLET}Items: ${g
      .items
      .join(this.ARROW)}`;
  }

  decodeGuidance(text: string | null | undefined): GuidanceResult | null {
    const m = /^GUIDANCE\n- Components:[ ]?([^\n]*)\n- Items:[ ]?([^\n]*)$/.exec(this.head(text));
    if (!m)
      return null;

    const components = this.splitIds(m[1]);
    return { components: components, items: this.splitIds(m[2]), componentsCovered: components.length === 0 };
  }

  encodePlay(entries: PlayEntry[]): string {
    return `PLAY${entries
      .map((e) => `${this.SUB_BULLET}${e.unit}: ${e.reason}`)
      .join("")}`;
  }

  decodePlay(text: string | null | undefined): PlayEntry[] | null {
    const raw = this.head(text);
    if (raw.indexOf(`PLAY${this.SUB_BULLET}`) !== 0)
      return null;

    const out: PlayEntry[] = [];
    const parts = raw
      .slice("PLAY".length + this
        .SUB_BULLET
        .length)
      .split(this.SUB_BULLET);

    for (let i = 0; i < parts.length; i++) {
      const m = /^([\w-]+): ([\s\S]*)$/.exec(parts[i]);
      if (!m)
        return null;

      out.push({ unit: m[1], reason: m[2] });
    }

    return out.length
      ? out
      : null;
  }

  encodeUnlock(hint: UnlockHint): string {
    return `Unlock ${this.unitName(hint.unit)} ${hint.how}`;
  }

  /** "Unlock <Unit name> <how>" → hint; the unit is the longest known name (active set first) that prefixes the text. */
  decodeUnlock(text: string | null | undefined): UnlockHint | null {
    const raw = this.head(text);
    if (raw.indexOf("Unlock ") !== 0)
      return null;

    const rest = raw.slice("Unlock ".length);
    const ids = activeUnits()
      .map((u) => u.id)
      .concat(Object.keys(UNIT));
    let best: string | null = null;
    for (let i = 0; i < ids.length; i++) {
      const u = UNIT[ids[i]];
      if (!u || rest.indexOf(`${u.name} `) !== 0)
        continue;

      if (!best || u
        .name
        .length > UNIT[best]
        .name
        .length)
        best = ids[i];
    }

    return best
      ? { unit: best, how: rest.slice(UNIT[best]
        .name
        .length + 1) }
      : null;
  }

  /** Which of the three shared line kinds a text is (null for every other line). */
  kindOf(text: string | null | undefined): "guidance" | "play" | "unlock" | null {
    const t = this.head(text);
    return (/^GUIDANCE(\n|$)/.test(t))
      ? "guidance"
      : (/^PLAY\n- /.test(t))
      ? "play"
      : (/^Unlock /.test(t))
      ? "unlock"
      : null;
  }

  /** Merge PLAY entries: one row per unit id, first reason wins, order kept. */
  mergePlay(entries: PlayEntry[] | null | undefined): PlayEntry[] {
    const seen: Record<string, boolean> = {};
    const out: PlayEntry[] = [];
    (entries || []).forEach((e) => {
      if (!e || !e.unit || seen[e.unit])
        return;

      seen[e.unit] = true;
      out.push({ unit: e.unit, reason: e.reason });
    });
    return out;
  }

  /** Unlock hints the player can still act on: every hint whose unit is owned (board or bench) is dropped. */
  openUnlocks(st: CoachState, hints: UnlockHint[] | null | undefined): UnlockHint[] {
    const seen: Record<string, boolean> = {};
    const out: UnlockHint[] = [];
    (hints || []).forEach((h) => {
      if (!h || !h.unit || seen[h.unit] || this.owns(st, h.unit))
        return;

      seen[h.unit] = true;
      out.push({ unit: h.unit, how: h.how });
    });
    return out;
  }

  /* ---------- GUIDANCE computation ---------- */

  /** Candidate item pool: completed CARRY / TANK items (no emblem, artifact, SPECIAL or Thief's Gloves), catalog order. */
  itemPool(): string[] {
    return ITEMS
      .filter((it) => this.isCandidate(it))
      .map((it) => it.id);
  }

  compute(st: CoachState, strat: StrategyDef | null | undefined, built?: SuggestBuildsResult | null): GuidanceResult {
    const bench = normalizeBench(st);
    const needs = this.openNeeds(bench, strat);
    const components = this.componentsOf(bench, strat, needs, built || null);
    return {
      components: components,
      items: this.itemsOf(bench, strat, needs),
      componentsCovered: components.length === 0
    };
  }

  /** Missing items per holder: the strategy hook when it has one, else the shared default (itemPrio || rankOrder + ranked). */
  needsOf(st: CoachState, strat: StrategyDef | null | undefined): GuidanceNeed[] {
    return (strat && typeof strat.guidanceNeeds === "function")
      ? strat.guidanceNeeds(st)
      : this.defaultNeeds(st, strat);
  }

  /** Default needs: owned holders first (strategy order), then not-owned targets; tier 0 = top-3 ranked, tier 1 = the rest. */
  defaultNeeds(st: CoachState, strat: StrategyDef | null | undefined): GuidanceNeed[] {
    const prio = (strat && (strat.itemPrio || strat.rankOrder)) || [];
    const owned = prio.filter((uid) => this.owns(st, uid));
    const rest = prio.filter((uid) => !this.owns(st, uid));
    const out: GuidanceNeed[] = [];
    owned
      .concat(rest)
      .forEach((uid) => {
      if (!UNIT[uid])
        return;

      remainingBisNeed(st, uid, this.BIS_TOP).forEach((iid) => {
        out.push({ unitId: uid, itemId: iid, tier: 0 });
      });
      this
        .tierOneOf(st, uid)
        .forEach((iid) => {
        out.push({ unitId: uid, itemId: iid, tier: 1 });
      });
    });
    return out;
  }

  /** Ranked items beyond the top-3 BiS slots (emblems / artifacts skipped) the unit does not already wear. */
  tierOneOf(st: CoachState, uid: string): string[] {
    const ranked = (UNIT[uid] && UNIT[uid].ranked) || [];
    const wornIds = worn(st, uid)
      .filter((e) => e.kind === "item")
      .map((e) => e.id);
    const out: string[] = [];
    let seen = 0;
    ranked.forEach((iid) => {
      const it = ITEM[iid];
      if (!it || it.emblem || isArtifactItem(iid))
        return;

      seen += 1;

      if (seen > this.BIS_TOP && wornIds.indexOf(iid) < 0)
        out.push(iid);
    });
    return out;
  }

  /**
   * Needs that still matter: candidate items only, holder has a free slot, a completed item on the bench covers one
   * matching need per copy (tier 0 first, then tier 1). Strategy order is kept inside each tier.
   */
  openNeeds(st: CoachState, strat: StrategyDef | null | undefined): GuidanceNeed[] {
    const pool = this.itemPool();
    const loot = this.lootCount(st);
    const live = this
      .needsOf(st, strat)
      .filter((n) => this.isLive(st, n, pool));
    const out: GuidanceNeed[] = [];
    [0, 1].forEach((tier) => {
      live.forEach((n) => {
        if (n.tier !== tier)
          return;

        if ((loot[n.itemId] || 0) > 0) {
          loot[n.itemId] -= 1;
          return;
        }

        out.push(n);
      });
    });
    return out;
  }

  /** Exactly ITEM_COUNT completed-item ids: tier 0 (craftable-now last), tier 1, tier 2 (generically strong), tier 3 padding. */
  itemsOf(st: CoachState, strat: StrategyDef | null | undefined, needs: GuidanceNeed[]): string[] {
    const pool = this.itemPool();
    const out: string[] = [];
    const add = (id: string): void => {
      if (out.length < this.ITEM_COUNT && out.indexOf(id) < 0 && pool.indexOf(id) >= 0)
        out.push(id);
    };
    const tier0 = this.uniqueIds(needs, 0);
    const hand = this.handBag(st);
    const setId = this.setIdOf(st);
    const ready = tier0.filter((id) => this.craftsFromHand(id, hand, setId));
    tier0
      .filter((id) => ready.indexOf(id) < 0)
      .forEach(add);
    ready.forEach(add);
    this
      .uniqueIds(needs, 1)
      .forEach(add);
    this
      .genericOrder(st, strat, pool)
      .forEach(add);
    pool.forEach(add);
    return out;
  }

  /** Tier 2 order: score = sum of (6 - index) over the active strategy's rankOrder units' ranked lists (owned x2). */
  genericOrder(st: CoachState, strat: StrategyDef | null | undefined, pool: string[]): string[] {
    const order = (strat && strat.rankOrder) || [];
    const score: Record<string, number> = {};
    order.forEach((uid) => {
      const u = UNIT[uid];
      if (!u)
        return;

      const factor = this.owns(st, uid)
        ? this.OWNED_FACTOR
        : 1;
      (u.ranked || []).forEach((iid, idx) => {
        if (idx >= this.RANK_DEPTH || pool.indexOf(iid) < 0)
          return;

        score[iid] = (score[iid] || 0) + (this.RANK_DEPTH - idx) * factor;
      });
    });
    return pool
      .filter((iid) => (score[iid] || 0) > 0 && !this.coveredByOwned(st, order, iid))
      .sort((a, b) => {
      const d = score[b] - score[a];
      return (d)
        ? d
        : pool.indexOf(a) - pool.indexOf(b);
    });
  }

  /** Up to COMPONENT_MAX component ids: completing picks first, then the strategy's base order. */
  componentsOf(st: CoachState, strat: StrategyDef | null | undefined, needs: GuidanceNeed[], built: SuggestBuildsResult | null): string[] {
    const out: string[] = [];
    const add = (id: string | null | undefined): void => {
      const known = !!id && COMPS.some((c) => c.id === id);

      if (id && known && out.indexOf(id) < 0)
        out.push(id);
    };
    const held = (built && built.need && built
      .need
      .held) || [];
    const setId = this.setIdOf(st);
    needs
      .slice()
      .sort((a, b) => a.tier - b.tier)
      .forEach((n) => {
      this
        .partnerOf(n.itemId, held, setId)
        .forEach(add);
    });
    ((built && built.need && built
      .need
      .picks) || []).forEach(add);
    preferredComponentIds(st, strat, this.COMPONENT_BASE).forEach(add);
    return out.slice(0, this.COMPONENT_MAX);
  }

  /** The missing half of `itemId` when exactly one recipe half is held (a same-half recipe is completed by that half). */
  partnerOf(itemId: string, held: string[], setId?: string): string[] {
    const rec = recipeOf(itemId, setId);
    if (!rec || !rec.a || !rec.b || !held.length)
      return [];

    const haveA = held.indexOf(rec.a) >= 0;
    const haveB = held.indexOf(rec.b) >= 0;
    return (rec.a === rec.b)
      ? (haveA
        ? [rec.a]
        : [])
      : (haveA && !haveB)
      ? [rec.b]
      : (haveB && !haveA)
      ? [rec.a]
      : [];
  }

  /* ---------- finalizer ---------- */

  /** True for a producer line the panel no longer shows (replaced by GUIDANCE). */
  isLegacyLine(text: string | null | undefined): boolean {
    const t = this.head(text);
    return /^Preferred components\b/i.test(t)
      || /^Need\b/.test(t)
      || /^Any component — builds are covered$/i.test(t);
  }

  finalize(
    st: CoachState,
    strat: StrategyDef | null | undefined,
    focus: DecideResult | null | undefined,
    actions: SuggestedAction[],
    built?: SuggestBuildsResult | null
  ): SuggestedAction[] {
    const rest = (actions || []).filter((a) => !this.isLegacyLine(a.text));
    const lines: SuggestedAction[] = [this.row(this.encodeGuidance(this.compute(st, strat, built)))];
    const play = this.mergePlay(focus && focus.play);
    const unlocks = this.openUnlocks(st, focus && focus.unlocks);
    const at = this.playIndex(rest);
    const playRows = play.length
      ? [this.row(this.encodePlay(play))]
      : [];
    const unlockRows = unlocks.map((h) => this.row(this.encodeUnlock(h)));
    const before = rest.slice(0, at);
    const after = rest.slice(at);

    if (playRows.length)
      return lines.concat(before, playRows, unlockRows, after);

    const hold = this.lastHoldIndex(before);
    return (hold < 0)
      ? lines.concat(unlockRows, before, after)
      : lines.concat(before.slice(0, hold + 1), unlockRows, before.slice(hold + 1), after);
  }

  /** PLAY goes ahead of the first BUILD / STRATEGY: / PIVOT line (else last). */
  playIndex(rest: SuggestedAction[]): number {
    for (let i = 0; i < rest.length; i++) {
      if (/^(BUILD\b|STRATEGY:|PIVOT\b)/i.test(this.head(rest[i].text)))
        return i;
    }
    return rest.length;
  }

  lastHoldIndex(list: SuggestedAction[]): number {
    let at = -1;
    list.forEach((a, i) => {
      if (/^HOLD\b/.test(this.head(a.text)))
        at = i;
    });
    return at;
  }

  /* ---------- helpers ---------- */

  row(text: string): SuggestedAction {
    return { text: text, craft: null, place: null, move: null, why: null };
  }

  head(text: string | null | undefined): string {
    return String(text || "").replace(/^\s+/, "");
  }

  splitIds(raw: string): string[] {
    return String(raw || "")
      .split(/\s*\u2192\s*/)
      .map((x) => x.trim())
      .filter(Boolean);
  }

  unitName(unitId: string): string {
    return UNIT[unitId]
      ? UNIT[unitId].name
      : unitId;
  }

  owns(st: CoachState, uid: string): boolean {
    return ((st.stars && st.stars[uid]) || 0) > 0;
  }

  isCandidate(it: ItemDef): boolean {
    const carryOrTank = it.role === "CARRY" || it.role === "TANK";
    return carryOrTank && !it.emblem && !it.artifact && it.id !== "tg";
  }

  isLive(st: CoachState, n: GuidanceNeed, pool: string[]): boolean {
    return !!n && !!UNIT[n.unitId] && pool.indexOf(n.itemId) >= 0 && freeSlots(st, n.unitId) > 0;
  }

  /** Item ids of one tier, first occurrence wins. */
  uniqueIds(needs: GuidanceNeed[], tier: number): string[] {
    const out: string[] = [];
    needs.forEach((n) => {
      if (n.tier === tier && out.indexOf(n.itemId) < 0)
        out.push(n.itemId);
    });
    return out;
  }

  lootCount(st: CoachState): Record<string, number> {
    const out: Record<string, number> = {};
    (st.loot || []).forEach((eq) => {
      if (eq && eq.kind === "item")
        out[eq.id] = (out[eq.id] || 0) + 1;
    });
    return out;
  }

  /** Every component in hand: bench, worn on any unit, loose on the loot strip. */
  handBag(st: CoachState): CompBag {
    const hand: CompBag = {};
    const bump = (id: string): void => { hand[id] = (hand[id] || 0) + 1; };
    Object
      .keys(st.comps || {})
      .forEach((id) => {
      for (let i = 0; i < (st.comps[id] || 0); i++)
        bump(id);
    });
    Object
      .keys(st.gear || {})
      .forEach((uid) => {
      worn(st, uid).forEach((e) => {
        if (e.kind === "comp")
          bump(e.id);
      });
    });
    (st.loot || []).forEach((eq) => {
      if (eq && eq.kind === "comp")
        bump(eq.id);
    });
    return hand;
  }

  /** True (and consumes the halves) when both recipe halves of `itemId` are already in hand. */
  craftsFromHand(itemId: string, hand: CompBag, setId?: string): boolean {
    const rec = recipeOf(itemId, setId);
    if (!rec || !rec.a || !rec.b)
      return false;

    const ok = (rec.a === rec.b)
      ? (hand[rec.a] || 0) >= 2
      : (hand[rec.a] || 0) >= 1 && (hand[rec.b] || 0) >= 1;

    if (ok) {
      hand[rec.a] -= 1;
      hand[rec.b] -= 1;
    }

    return ok;
  }

  /** True when an owned strategy unit already wears `itemId` and lists it in its own BiS. */
  coveredByOwned(st: CoachState, order: string[], itemId: string): boolean {
    return order.some((uid) => {
      const listed = !!UNIT[uid] && (UNIT[uid].ranked || []).indexOf(itemId) >= 0;
      const wears = worn(st, uid).some((e) => e.kind === "item" && e.id === itemId);
      return this.owns(st, uid) && listed && wears;
    });
  }

  setIdOf(st: CoachState): string | undefined {
    return (st && st.set)
      ? resolveSetAndStrategy(st.set, st.strategy).set
      : undefined;
  }
}

const guidance = new StrategyGuidance();
