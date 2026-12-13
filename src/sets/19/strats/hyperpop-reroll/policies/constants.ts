/** Hyperpop Reroll static tables (BiS, prio, holder tie-break). */
class HyperpopRerollConstants {
  STAR3: string[] = ["ziggs", "kobuko", "lulu"];
  // Final board at 8: Teemo, Seraphine, Kobuko, Ziggs, Garen, Swain, Lulu, Tristana (Mobalytics, PROVISIONAL)
  BOARD_PRIO: string[] = ["ziggs", "seraphine", "kobuko", "lulu", "tristana", "teemo", "swain", "garen"];
  // Plan / portrait #: Ziggs → Kobuko → Teemo → Seraphine → Tristana → leftovers.
  ITEM_PRIO: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana", "lulu", "swain", "garen"];
  /** Fill these to 3 items before leftovers (Lulu / Swain / Garen). */
  PRIMARY_ITEM_HOLDERS: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana"];
  /** Leftovers: Lulu waits on all primaries; Swain/Garen take tank items once Kobuko is full. */
  LEFTOVER_ITEM_HOLDERS: string[] = ["lulu", "swain", "garen"];
  FRONT: string[] = ["kobuko", "swain", "garen"];
  TANK_IDS: string[] = ["kobuko", "swain", "garen"];
  CARRY_IDS: string[] = ["tristana", "teemo", "seraphine"];
  EARLY_CARRY: string[] = ["ziggs"]; // tempo holder until Teemo
  /** Damage item ids (carry / AP / AD) routed on the damage line. */
  DAMAGE_ITEM_IDS: string[] = ["rb", "jg", "flail", "nashor", "dcap", "shojin", "morello", "void", "ie", "lw"];
  /** Tank item ids routed to Kobuko first. */
  TANK_ITEM_IDS: string[] = ["visage", "warmog", "gargoyle", "bramble", "claw"];
  /** Loose components that follow the tank holder line (Kobuko first). */
  TANK_COMP_IDS: string[] = ["vest", "cloak", "belt"];
  /**
   * Deterministic tie-break when holders score equally for an item/component
   * (Ziggs > Kobuko > Teemo > Seraphine > Tristana). Independent of ownership.
   */
  HOLDER_TIEBREAK: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana"];
  /*
   * Positioning tables (req/prompts/hyperpop-dynamic-positioning.md). Hex = [row, col], row 0 = front, cols 0-6.
   * Guide: HP-ACADEMY and HP-BLITZ-COMPS (board indexes: Kobuko solo in row 0, Swain / Garen in row 1, Tristana
   * alone in the far corner, carries bunched on the other side; the back row is mirrored here so Ziggs sits in
   * [3,6]). HP-MOBALYTICS is cited by the prompt but was not fetched (HP-MOBALYTICS in req/set19-hyperpop-reroll-guides.md).
   * Guides disagree on Kobuko solo (HP-ACADEMY, HP-BLITZ-COMPS) vs a flat three-tank wall (PivotTFT, Mobalytics per the
   * prompt); solo Kobuko is followed (3-2 in the prompt's tally).
   */
  /** Tank slot order: the first fielded one is the row-0 anchor. */
  TANK_ORDER: string[] = ["kobuko", "garen", "swain"];
  /** Row-0 anchor hex (Guide: HP-ACADEMY / HP-BLITZ-COMPS Kobuko [0,3]). */
  ANCHOR_HEX: PosCoord = [0, 3];
  /** Fixed second-line hexes behind a Kobuko anchor. UNGUIDED: guides put Swain [1,2] / Garen [1,3] (unmirrored); the prompt swaps them. */
  SECOND_LINE_HEX: Record<string, PosCoord> = { swain: [1, 3], garen: [1, 2] };
  /** Row-0 filler cols, right of the anchor first. UNGUIDED. */
  ROW0_FILL: number[] = [4, 2, 5, 1, 6, 0];
  /** Overflow cols for rows 1 then 2. UNGUIDED. */
  OVERFLOW_FRONT_COLS: number[] = [3, 2, 4, 1, 5, 0, 6];
  /** Ziggs's corner (Guide: HP-ACADEMY mirrored; HP-MOBALYTICS per the prompt). */
  CARRY_HEX: PosCoord = [3, 6];
  /** Far-corner bait for Tristana (Guide: HP-ACADEMY / HP-BLITZ-COMPS). */
  BAIT_HEX: PosCoord = [3, 0];
  /** Back-group size at which Tristana leaves the compact line for the bait corner. UNGUIDED: no guide gives a count. */
  BAIT_MIN_BACK = 5;
  BACK_COLS: number[] = [6, 5, 4, 3, 2, 1, 0];
  /** Carry-side order once Teemo is fielded (Guide: HP-ACADEMY mirrored: Seraphine, Teemo, Lulu from the corner). */
  GOAL_BACK_ORDER: string[] = ["seraphine", "teemo", "lulu", "tristana"];
  /** Tie-break before Teemo exists. UNGUIDED: the damage-item rule (Lulu next to Ziggs while she holds Teemo's items) has no guide. */
  EARLY_BACK_ORDER: string[] = ["seraphine", "lulu", "tristana"];
  /** PROVISIONAL: refresh ~Dec 15 (patch 19.2). */
  BIS: Record<string, string[]> = {
    ziggs: ["rb", "jg", "flail"],
    kobuko: ["visage", "gargoyle", "gargoyle", "bramble", "claw"],
    teemo: ["nashor", "jg", "flail"],
    seraphine: ["shojin", "morello", "void"],
    tristana: ["ie", "lw", "shojin"]
  };
}
var hyperpopRerollConstants = new HyperpopRerollConstants();
