import type { GameFileAction } from "./game-file-action";

export interface ParsedGameFile {
  set: string;
  strategy: string;
  /** Action tokens per line, or snapshot payload. */
  actions: GameFileAction[];
}
