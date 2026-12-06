interface CoachState {
  level: string;
  xp: string;
  gold: string;
  hp: string;
  stage: string;
  players: string;
  reforger: string;
  randomize: boolean;
  interestDisabled: boolean;
  /** When true, each level's XP requirement is max(2, normal − 2) (TFT cheap levels). */
  cheapLevels: boolean;
  /**
   * When true, strategy-configured optional ORDER/ACTIONS tips are hidden (display-only).
   */
  hideOptionalOrderSteps: boolean;
  /** Active TFT set id (e.g. "set18"). Empty → strategy select disabled. */
  set: string;
  /** Strategy id within the active set (e.g. "eclipse"). */
  strategy: string;
  stars: StarMap;
  /**
   * Bench fodder toward the next star: extra 1★-equivalent copies not already
   * reflected in `stars[id]` (0–5). At 2★ with 5 extras, one more copy → 3★.
   */
  extras: ExtrasMap;
  comps: CompBag;
  gear: GearTable;
  loot: Equip[];
  placed: PlacedUnit[];
}
