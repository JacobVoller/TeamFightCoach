/* Hyperpop Reroll preferred-component picks (carousel / armory / augment).
   Pure live scorer — never uses static itemPrio. Structured reasons only (no display copy). */
class HyperpopComponentPicksPolicy {
  /** Plan holders in fixed priority; Ziggs always counts, Teemo only when owned. */
  countedHolders(st: CoachState): string[] {
    const plan = ["ziggs", "kobuko", "teemo", "seraphine", "tristana"];
    const out: string[] = [];
    for (let i = 0; i < plan.length; i++) {
      const uid = plan[i];

      if (uid === "ziggs") {
        out.push(uid);
        continue;
      }

      if ((st.stars[uid] || 0) > 0)
        out.push(uid);
    }
    return out;
  }

  holderWeight(holders: string[], uid: string): number {
    const idx = holders.indexOf(uid);
    return (idx < 0)
      ? 0
      : Math.max(1, 5 - idx);
  }

  /** Primary build + Kobuko fallbacks from Hyperpop BIS (not UNIT.ranked). */
  holderBuild(uid: string): { primary: string[]; fallbacks: string[] } {
    const bis = (hyperpopRerollConstants.BIS[uid] || []).slice();

    if (uid === "kobuko") {
      const primary: string[] = [];
      const fallbacks: string[] = [];
      let gargLeft = 2;
      for (let i = 0; i < bis.length; i++) {
        const iid = bis[i];

        if (iid === "warmog" || (iid === "gargoyle" && gargLeft > 0)) {
          primary.push(iid);
          if (iid === "gargoyle")
            gargLeft -= 1;
        } else {
          fallbacks.push(iid);
        }

      }
      return { primary: primary, fallbacks: fallbacks };
    }

    return { primary: bis.slice(0, 3), fallbacks: [] };
  }

  finishedItemCount(st: CoachState, uid: string): number {
    return worn(st, uid)
      .filter((e) => e.kind === "item")
      .length;
  }

  /** Missing recipes for one holder (slot order), capped by free item slots. */
  missingRecipes(st: CoachState, uid: string): HyperpopMissingRecipe[] {
    const free = Math.max(0, 3 - hyperpopComponentPicksPolicy.finishedItemCount(st, uid));
    if (free <= 0)
      return [];

    const build = hyperpopComponentPicksPolicy.holderBuild(uid);
    const wornLeft: Record<string, number> = {};
    worn(st, uid).forEach((e) => {
      if (e.kind === "item")
        wornLeft[e.id] = (wornLeft[e.id] || 0) + 1;
    });

    function takeWorn(iid: string): boolean {
      if ((wornLeft[iid] || 0) <= 0)
        return false;

      wornLeft[iid] -= 1;
      return true;
    }

    const missing: HyperpopMissingRecipe[] = [];
    function pushMissing(iid: string, fallback: boolean): boolean {
      if (missing.length >= free)
        return false;

      const it = ITEM[iid];
      const skipItem = !it || it.emblem || it.role === "SPECIAL";
      if (skipItem || !it.a || !it.b)
        return true;

      const rec = recipeOf(it) || { a: it.a, b: it.b };
      if (!rec.a || !rec.b)
        return true;

      missing.push({
        unitId: uid,
        itemId: iid,
        slotIndex: missing.length,
        fallback: fallback,
        a: rec.a,
        b: rec.b,
        remaining: hyperpopComponentPicksPolicy.halvesNeeded(rec.a, rec.b)
      });
      return true;
    }

    let primaryOpen = false;
    for (let i = 0; i < build
      .primary
      .length; i++) {
      const iid = build.primary[i];
      if (takeWorn(iid))
        continue;

      primaryOpen = true;
      if (!pushMissing(iid, false))
        break;
    }

    // Fallbacks only after every primary is worn (covered) and slots remain.

    if (!primaryOpen && missing.length < free) {
      for (let i = 0; i < build
        .fallbacks
        .length && missing.length < free; i++) {
        const iid = build.fallbacks[i];
        if (takeWorn(iid))
          continue;

        pushMissing(iid, true);
      }
    }

    return missing;
  }

  halvesNeeded(a: string, b: string): CompBag {
    const n: CompBag = {};
    n[a] = (n[a] || 0) + 1;
    n[b] = (n[b] || 0) + 1;
    return n;
  }

  remainingTotal(rem: CompBag): number {
    let n = 0;
    const keys = Object.keys(rem);
    for (let i = 0; i < keys.length; i++)
      n += rem[keys[i]] || 0;
    return n;
  }

  /** Allocate owned comps onto missing recipes (holder prio → slot order). */
  allocateSupply(st: CoachState, holders: string[], recipes: HyperpopMissingRecipe[]): void {
    const bench: CompBag = {};
    COMP8.forEach((c) => { bench[c] = Math.max(0, (st.comps && st.comps[c]) || 0); });

    const wornPool: Record<string, CompBag> = {};
    holders.forEach((uid) => {
      const pool: CompBag = {};
      COMP8.forEach((c) => { pool[c] = 0; });
      worn(st, uid).forEach((e) => {
        if (e.kind === "comp" && Object
          .prototype
          .hasOwnProperty
          .call(pool, e.id))
          pool[e.id] += 1;
      });
      wornPool[uid] = pool;
    });

    function takeFrom(pool: CompBag, cid: string): boolean {
      if ((pool[cid] || 0) <= 0)
        return false;

      pool[cid] -= 1;
      return true;
    }

    for (let hi = 0; hi < holders.length; hi++) {
      const uid = holders[hi];
      for (let ri = 0; ri < recipes.length; ri++) {
        const r = recipes[ri];
        if (r.unitId !== uid)
          continue;

        const needIds = Object.keys(r.remaining);
        for (let ni = 0; ni < needIds.length; ni++) {
          const cid = needIds[ni];
          while ((r.remaining[cid] || 0) > 0) {
            const fromWorn = wornPool[uid] && takeFrom(wornPool[uid], cid);
            const got = fromWorn || takeFrom(bench, cid);
            if (!got)
              break;

            r.remaining[cid] -= 1;
          }
        }
      }
    }
  }

  slotWeight(recipe: HyperpopMissingRecipe): number {
    return recipe.fallback
      ? 1
      : Math.max(1, 3 - recipe.slotIndex);
  }

  /** Score contribution if picking C for this open recipe (0 if C not needed). */
  recipeContribution(recipe: HyperpopMissingRecipe, compId: string, holderW: number): number {
    if ((recipe.remaining[compId] || 0) <= 0)
      return 0;

    if (hyperpopComponentPicksPolicy.remainingTotal(recipe.remaining) <= 0)
      return 0;

    // Completing = after consuming one C, nothing remains.
    const wouldLeft = hyperpopComponentPicksPolicy.remainingTotal(recipe.remaining) - 1;
    const completion = wouldLeft <= 0
      ? 3
      : 1;
    return holderW * hyperpopComponentPicksPolicy.slotWeight(recipe) * completion;
  }

  rank(st: CoachState): HyperpopComponentPicksResult {
    const holders = hyperpopComponentPicksPolicy.countedHolders(st);
    const recipes: HyperpopMissingRecipe[] = [];
    holders.forEach((uid) => {
      hyperpopComponentPicksPolicy
        .missingRecipes(st, uid)
        .forEach((r) => recipes.push(r));
    });
    hyperpopComponentPicksPolicy.allocateSupply(st, holders, recipes);

    const open = recipes.filter((r) => hyperpopComponentPicksPolicy.remainingTotal(r.remaining) > 0);
    const scores: Record<string, number> = {};
    const bestRecipe: Record<string, HyperpopMissingRecipe | null> = {};
    const bestContrib: Record<string, number> = {};
    COMP8.forEach((c) => {
      scores[c] = 0;
      bestRecipe[c] = null;
      bestContrib[c] = -1;
    });

    open.forEach((r) => {
      const hw = hyperpopComponentPicksPolicy.holderWeight(holders, r.unitId);
      COMP8.forEach((c) => {
        const add = hyperpopComponentPicksPolicy.recipeContribution(r, c, hw);
        if (add <= 0)
          return;

        scores[c] += add;
        const betterHolder = !bestRecipe[c]
          || holders.indexOf(r.unitId) < holders.indexOf(bestRecipe[c]!.unitId);

        if (add > bestContrib[c] || (add === bestContrib[c] && betterHolder)) {
          bestContrib[c] = add;
          bestRecipe[c] = r;
        }

      });
    });

    const ranked = COMP8
      .slice()
      .filter((c) => scores[c] > 0)
      .sort((a, b) => {
      const d = scores[b] - scores[a];
      if (d)
        return d;

      const ra = bestRecipe[a];
      const rb = bestRecipe[b];
      const ha = ra
        ? holders.indexOf(ra.unitId)
        : 99;
      const hb = rb
        ? holders.indexOf(rb.unitId)
        : 99;
      return (ha !== hb)
        ? ha - hb
        : COMP8.indexOf(a) - COMP8.indexOf(b);
    });

    const picks: HyperpopComponentPick[] = ranked
      .slice(0, 5)
      .map((compId) => {
      const r = bestRecipe[compId]!;
      const completes = hyperpopComponentPicksPolicy.remainingTotal(r.remaining) === 1
        && (r.remaining[compId] || 0) > 0;
      return {
        compId: compId,
        score: scores[compId],
        reasonCode: completes
          ? "preferred.comp.completes"
          : "preferred.comp.toward",
        params: { itemId: r.itemId, unitId: r.unitId, compId: compId }
      };
    });

    return {
      picks: picks,
      covered: picks.length === 0
    };
  }

  preferredComponentIds(st: CoachState, limit?: number): string[] {
    const n = Math.max(1, Math.min(8, limit == null
      ? 5
      : limit));
    return hyperpopComponentPicksPolicy
      .rank(st)
      .picks
      .slice(0, n)
      .map((p) => p.compId);
  }
}

var hyperpopComponentPicksPolicy = new HyperpopComponentPicksPolicy();
