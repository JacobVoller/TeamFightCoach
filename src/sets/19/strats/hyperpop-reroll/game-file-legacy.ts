/** Legacy game-file / snapshot JSON key (golden game cases). */
function hideOptionalOrderSnapshotKey(): string {
  return "hideSeraphineStep";
}

function readHideOptionalOrderFromSnapshot(
  raw: Record<string, unknown>,
  prev: boolean
): boolean {
  if (raw.hideOptionalOrderSteps != null)
    return !!raw.hideOptionalOrderSteps;

  const legacy = raw[hideOptionalOrderSnapshotKey()];
  return legacy != null
    ? !!legacy
    : prev;
}