/** Set-owned trait catalog entry (unit unlock lists + UI color). */
interface SetTraitDef {
  name: string;
  /** Unit ids that contribute stacks (empty for composite traits like Eclipse). */
  ids: string[];
  /** Accent used by trait panel / unit chips when present. */
  color?: string;
}
