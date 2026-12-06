/* Hyperpop Reroll pivot policy (Phase 3 Step 1b). */
class HyperpopPivotPolicy {
  ionicOpenerReady(st: CoachState): boolean {
    if ((st
      .stars
      .annie || 0) >= 2 || (st
      .stars
      .shyvana || 0) > 0)
      return true;

    const tankIds = ["gargoyle", "warmog", "visage", "crown", "bramble", "claw", "sunfire", "steadfast", "vow"];
    const holders = ["elise", "annie", "shyvana", "tibbers", "kobuko", "swain", "garen"];
    for (let i = 0; i < holders.length; i++) {
      const id = holders[i];
      if (!(st.stars[id] > 0))
        continue;

      const _cb27 = worn(st, id).some((e) => e.kind === "item" && tankIds.indexOf(e.id) >= 0);
      if (_cb27)
        return true;
    }
    const comps = st.comps || {};
    // Completed tank crafts already slam from vest/cloak/belt — also count owned pairs as slam signal
    return ((comps.vest || 0) + (comps.cloak || 0) + (comps.belt || 0) >= 2)
      ? true
      : false;
  }

  jhinOpenerReady(st: CoachState): boolean {
    if ((st
      .stars
      .jhin || 0) > 0 || (st
      .stars
      .thresh || 0) > 0)
      return true;

    const classical = set19HyperpopRerollStrategy.traitIds("Classical");
    const nClassical = classical
      .filter((id) => (st.stars[id] || 0) > 0)
      .length;
    if (nClassical >= 2)
      return true;

    const adDone = ["lw", "ie", "db"];
    const holders = ownedIds(st.stars);
    for (let i = 0; i < holders.length; i++) {
      const _cb28 = worn(st, holders[i]).some((e) => e.kind === "item" && adDone.indexOf(e.id) >= 0);
      if (_cb28)
        return true;
    }
    const comps = st.comps || {};
    return ((comps.sword || 0) + (comps.bow || 0) + (comps.gloves || 0) >= 2)
      ? true
      : false;
  }

  pivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    if (ecl !== false)
      return null;

    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    if (!stageGe(stage, "3-2"))
      return null;

    const ionic = hyperpopPivotPolicy.ionicOpenerReady(st);
    const jhin = hyperpopPivotPolicy.jhinOpenerReady(st);

    if (ionic && jhin) {
      // Prefer the line whose items were already slammed
      const tankLead = hyperpopPivotPolicy.ionicOpenerReady(st);

      const annieLead = (st
        .stars
        .annie || 0) >= 2 || worn(st, "annie").some((e) => e.kind === "item");
      const shyvanaLead = (st
        .stars
        .shyvana || 0) > 0 || worn(st, "shyvana").some((e) => e.kind === "item");

      if (tankLead && (annieLead || shyvanaLead)) {
        return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
      }

      const hasJhinItem = worn(st, "jhin").some((e) => e.kind === "item");
      const jhinLead = (st
        .stars
        .jhin || 0) > 0 || (st
        .stars
        .thresh || 0) > 0 || hasJhinItem;

      return (jhinLead)
        ? "PIVOT to Classical Jhin: Hyperpop opener is dead (switch STRATEGY to Classical Jhin)"
        : "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
    }

    return (ionic)
      ? "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)"
      : (jhin)
      ? "PIVOT to Classical Jhin: Hyperpop opener is dead (switch STRATEGY to Classical Jhin)"
      : null;
  }

  jazzPivotReason(st: CoachState): string | null {
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    return (!stageGe(stage, "3-2"))
      ? null
      : ((st
        .stars
        .ziggs || 0) > 0 || (st
        .stars
        .kobuko || 0) > 0)
      ? null
      : "PIVOT to Ionic Spark Jazz Jinx: Hyperpop opener missed — no Ziggs or Kobuko (switch STRATEGY to Ionic Spark Jazz Jinx)";
  }

  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    const hasKobuko = owned.indexOf("kobuko") >= 0;
    const hasZiggs = owned.indexOf("ziggs") >= 0;
    return (hasKobuko)
      ? true
      : (stageGe(stage, "3-2") && hasZiggs)
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
      : (hasZiggs)
      ? true
      : false;
  }

  star3Target(st: CoachState, miss: string): { who: string; note: string | null } {
    const have = (id: string): boolean => (st.stars[id] || 0) > 0;
    if (have(miss) || miss === "ziggs")
      return { who: `${UNIT[miss].name  } 3`, note: null };

    const alt = hyperpopRerollConstants.STAR3.filter((id) => (st.stars[id] || 0) < 3 && (have(id) || id === "ziggs"))[0];
    const how = miss === "kobuko"
      ? "put a completed item on 2-star Ziggs"
      : "10 Hyperpop casts with Hyperpop active";
    return {
      who: alt
        ? `${UNIT[alt].name  } 3`
        : "upgrades",
      note: `${UNIT[miss].name  } is not unlocked yet — ${  how  }; not in the shop before then`
    };
  }

  traitCounts(owned: string[], extra?: TraitBonus | null | undefined): TraitCountRow[] {
    extra = extra || {};
    const known: Record<string, boolean> = {};
    const out = set19HyperpopRerollStrategy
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
    return out;
  }

  questUnitIds(): readonly UnitId[] {
    return ["lulu", "tristana", "teemo", "seraphine"];
  }
}
var hyperpopPivotPolicy = new HyperpopPivotPolicy();

function hyperpopQuestUnitIds(): readonly UnitId[] {
  return hyperpopPivotPolicy.questUnitIds();
}
