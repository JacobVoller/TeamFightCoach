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
  TANK_ITEM_IDS: string[] = ["warmog", "gargoyle", "bramble", "claw"];
  /** Loose components that follow the tank holder line (Kobuko first). */
  TANK_COMP_IDS: string[] = ["vest", "cloak", "belt"];
  /**
   * Deterministic tie-break when holders score equally for an item/component
   * (Ziggs > Kobuko > Teemo > Seraphine > Tristana). Independent of ownership.
   */
  HOLDER_TIEBREAK: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana"];
  /** PROVISIONAL: refresh ~Dec 15 (patch 19.2). */
  BIS: Record<string, string[]> = {
    ziggs: ["rb", "jg", "flail"],
    kobuko: ["warmog", "gargoyle", "gargoyle", "bramble", "claw"],
    teemo: ["nashor", "jg", "flail"],
    seraphine: ["shojin", "morello", "void"],
    tristana: ["ie", "lw", "shojin"]
  };
  /** JG / Flail move from Ziggs → Teemo once Teemo is unlocked (remover / reforger). */
  ZIGGS_TEEMO_HANDOFF: string[] = ["jg", "flail"];
  /** Live routing order for legacy holderScore paths: Teemo #3 once owned. */
}
var hyperpopRerollConstants = new HyperpopRerollConstants();
