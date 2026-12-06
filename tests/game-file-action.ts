export type GameFileAction =
  | { kind: "tokens"; tokens: string[] }
  | { kind: "snapshot"; state: Record<string, unknown> };