/* CraftRemoval — shared "take the component off that unit first" advice for EVERY set and strategy
   (req/site-requirements.md "Combine from another unit's component").

   A COMBINE line makes an item from two components. The bench is used first, then the destination's own worn components,
   then components worn by any other unit (ItemCraft.craftAttempt — the same function the COMBINE button runs). When a
   component comes off a unit other than the one that receives the item, the player has to take it off that unit, and
   today's COMBINE text never says which. This pass replays the finished batch in order (same replay ActionCapacity uses, so
   earlier PLACE / COMBINE / MOVE lines are accounted for) and puts one informational line

     REMOVE Negatron Cloak from Kobuko

   directly before each COMBINE that needs it (one line per source unit; a unit giving up two components gets one
   "REMOVE A and B from U" line). A component worn on the destination itself needs no line. Components are taken off
   freely (only completed items need a Reforger); the line has no payload because clicking the COMBINE does the removal.
   Pure: never mutates `st`, `built` or the incoming actions. */
class CraftRemoval {

  /** Taken components that leave a unit other than `destId`, grouped per source unit in take order. */
  groups(taken: CraftTake[] | null | undefined, destId: string): Array<{ unit: string; comps: string[] }> {
    const out: Array<{ unit: string; comps: string[] }> = [];
    (taken || []).forEach((t) => {
      if (t.unit === destId)
        return;

      let g = out.filter((x) => x.unit === t.unit)[0];

      if (!g) {
        g = { unit: t.unit, comps: [] };
        out.push(g);
      }

      g
        .comps
        .push(t.comp);
    });
    return out;
  }

  /** REMOVE lines for one COMBINE (empty when every component is on the bench or already on the destination). */
  lines(b: BuildRow, r: CraftResult): SuggestedAction[] {
    return this
      .groups(r.taken, b.unit)
      .map((g): SuggestedAction => ({
        text: coach
          .craft
          .removeCompLine(g.comps, UNIT[g.unit]
            ? UNIT[g.unit].name
            : g.unit),
        craft: null,
        place: null,
        move: null,
        why: `for ${b
          .item
          .name} on ${b.unitName}`
      }));
  }

  /** Insert the REMOVE lines before each COMBINE that pulls a component off another unit. */
  annotate(st: CoachState, built: SuggestBuildsResult | null | undefined, actions: SuggestedAction[]): SuggestedAction[] {
    const sim = actionCapacity.begin(st);
    const out: SuggestedAction[] = [];
    actions.forEach((a) => {
      const b = a.craft != null && built && built.builds
        ? built.builds[a.craft]
        : null;
      const made = b && b.item && b.unit
        ? craftResult(sim.st, b.item, b.unit, b.off || null)
        : null;
      actionCapacity.replay(sim, a, built);

      if (b && made) {
        this
          .lines(b, made)
          .forEach((line) => { out.push(line); });
      }

      out.push(a);
    });
    return out;
  }
}
const craftRemoval = new CraftRemoval();
