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
  /** Active TFT set id (e.g. "set18"). Empty → strategy select disabled. */
  set: string;
  /** Strategy id within the active set (e.g. "eclipse"). */
  strategy: string;
  stars: StarMap;
  comps: CompBag;
  gear: GearTable;
  loot: Equip[];
  placed: PlacedUnit[];
}
