interface GameStateFactory {
  fromCoachState(st: CoachState): GameState;
  toCoachState(gs: GameState): CoachState;
  freeze(gs: GameState): GameState;
  cloneMutable(gs: GameState): CoachState;
}
