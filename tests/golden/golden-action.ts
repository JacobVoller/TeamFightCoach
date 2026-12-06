export interface GoldenAction {
  text: string;
  why: string;
  craft: number | null;
  place: PlaceAction | null;
  move: MoveAction | null;
  label: string;
}
