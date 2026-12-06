interface SuggestedAction{
  text: string;
  why?: string | null;
  craft?: number | null;
  place?: PlaceAction | null;
  move?: MoveAction | null;
}
