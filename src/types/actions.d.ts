interface PlaceAction {
  comp?: string;
  unit: string;
  loot?: number;
  from?: string;
}

interface MoveStep {
  kind: "item";
  from: string;
  to: string | null;
  item: string;
}

type MoveAction =
  | { kind: "item"; from: string; to: string | null; item: string }
  | { kind: "steps"; steps: MoveStep[] }
  | { kind: "tank"; from: string; to: string }
  | { kind: "extras"; from: string; to: string | null; item: string; count: number }
  | { kind: "reforge"; from: string; eq: Equip };

interface SuggestedAction {
  text: string;
  why?: string | null;
  craft?: number | null;
  place?: PlaceAction | null;
  move?: MoveAction | null;
}
