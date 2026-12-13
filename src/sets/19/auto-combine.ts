/* Set 19 shared auto-combine guard (used by Jazz Jhin, Hyperpop Reroll and Ionic Spark).
   In TFT two components on one unit merge into whatever item they make, so advising a PLACE (or MOVE) of a
   component beside a resident one is only valid when that pair is the intended item. Spec: req/set19-jhin.md
   "Auto-combine rule" and req/strategy-template.md §5 (applies to every Set 19 strategy). Pure helpers; no strategy state. */
class Set19AutoCombine {
  /** Completed item (recipe result) two components auto-combine into on one unit, or null when the pair makes nothing. */
  combinesInto(a: string, b: string): string | null {
    const hit = recipesForSet("set19").filter((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))[0];
    return hit
      ? hit.result
      : null;
  }

  /** True when putting compId on a unit that already holds `resident` components would auto-combine into an item. */
  wouldAutoCombine(compId: string, resident: string[]): boolean {
    return resident.some((r) => set19AutoCombine.combinesInto(compId, r) != null);
  }

  /** Components resident on a unit: worn in the board state plus any pending PLACEs from the same pass. */
  residentComps(st: HasGear, uid: string, pending?: Record<string, string[]> | null): string[] {
    return worn(st, uid)
      .filter((e) => e.kind === "comp")
      .map((e) => e.id)
      .concat((pending && pending[uid]) || []);
  }

  /**
   * First resident component that would auto-combine with compId into an item `intended` does not accept
   * (null when every pairing is harmless or is the intended item). `intended` defaults to "nothing is intended".
   */
  clash(compId: string, resident: string[], intended?: (iid: string) => boolean): { resident: string; result: string } | null {
    for (let i = 0; i < resident.length; i++) {
      const made = set19AutoCombine.combinesInto(compId, resident[i]);
      if (made != null && !(intended && intended(made)))
        return { resident: resident[i], result: made };
    }
    return null;
  }
}
const set19AutoCombine = new Set19AutoCombine();
