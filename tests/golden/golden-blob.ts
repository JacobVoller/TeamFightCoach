import type { GoldenAction } from "./golden-action";
import type { GoldenBuild } from "./golden-build";
import type { GoldenDecide } from "./golden-decide";
import type { GoldenPlace } from "./golden-place";

export interface GoldenBlob {
  decide: GoldenDecide;
  builds: GoldenBuild[];
  places: GoldenPlace[];
  pickLine: string | null;
  placementNotes: string[];
  placementBad: string[];
  itemNotes: Array<{ text: string; why: string; move: MoveAction | null }>;
  actions: GoldenAction[];
}
