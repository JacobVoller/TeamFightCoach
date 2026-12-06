/**
 * Canonical recommendation blob for behavior-lock snapshots.
 * Shape must stay stable across the OO refactor (adapter from PlayerRecommendations later).
 */
import type { CoachVm } from "../harness";
import type { GoldenBlob } from "./golden-blob";
import type { GoldenPlace } from "./golden-place";

export type { GoldenBlob } from "./golden-blob";

/** Stable JSON stringify (sorted object keys recursively). */
export function stableStringify(value: unknown): string {
  return `${JSON.stringify(sortKeys(value), null, 2)  }\n`;
}

function sortKeys(value: unknown): unknown {
  if (value === null || typeof value !== "object")
    return value;

  if (Array.isArray(value))
    return value.map(sortKeys);

  const obj = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  Object
    .keys(obj)
    .sort()
    .forEach((k) => {
    out[k] = sortKeys(obj[k]);
  });
  return out;
}

function noteText(raw: CoachNote | null | undefined): string {
  return (raw && typeof raw === "object")
    ? String(raw.text || "")
    : String(raw || "");
}

function noteWhy(raw: CoachNote | null | undefined): string {
  return raw && typeof raw === "object" && raw.why
    ? String(raw.why).trim()
    : "";
}

function noteMove(raw: CoachNote | null | undefined): MoveAction | null {
  return raw && typeof raw === "object" && raw.move
    ? raw.move
    : null;
}

/**
 * Run the live coaching pipeline and return a canonical recommendations blob.
 */
export function captureRecommendations(ctx: CoachVm, st: CoachState): GoldenBlob {
  const sets = ctx
    .coach
    .sets;
  sets.applyActiveFromState(st);
  const focus = sets.decide(st);
  const built = sets.suggestBuilds(st, focus.eclipse);
  const spots = sets.placementNotes(st.placed, st);
  const mistakes = sets.itemNotes(st);
  const actions = sets.suggestedActions(st, focus, spots, mistakes, built);

  const badKeys = Object
    .keys(spots.bad || {})
    .filter((k) => spots.bad[k])
    .sort();

  return {
    decide: {
      action: String(focus.action || ""),
      reasons: (focus.reasons || []).map((r) => String(r)),
      eclipse: focus.eclipse,
      traits: (focus.traits || []).map((t) => ({
        name: t.name,
        n: t.n,
        need: t.need,
        on: t.on
      }))
    },
    builds: (built.builds || []).map((b) => ({
      unit: b.unit,
      itemId: b.item
        ? b
          .item
          .id
        : "",
      note: String(b.note || ""),
      off: b.off,
      have: !!b.have
    })),
    places: (built.places || []).map((p) => {
      const row: GoldenPlace = {
        comp: p.comp,
        unit: p.unit || "",
        why: String(p.why || "")
      };
      if (p.loot != null)
        row.loot = p.loot;

      return row;
    }),
    pickLine: built.pickLine == null
      ? null
      : String(built.pickLine),
    placementNotes: (spots.notes || []).map((n) => String(n)),
    placementBad: badKeys,
    itemNotes: (mistakes || []).map((m) => ({
      text: noteText(m),
      why: noteWhy(m),
      move: noteMove(m)
    })),
    actions: actions.map((a) => ({
      text: String(a.text || ""),
      why: String(a.why || "").trim(),
      craft: a.craft == null
        ? null
        : a.craft,
      place: a.place || null,
      move: a.move || null,
      label: String(ctx
        .coachView
        .actionLabel(a) || a.text || "").trim()
    }))
  };
}
