/** Shared type aliases for classic global scripts (module: None). */

type PosCoord = [number, number];
type EclipsePlan = boolean | null;
type EquipKind = "item" | "comp";
type ItemRole = "CARRY" | "TANK" | "SPECIAL" | "EMBLEM";
type StatKey = "level" | "xp" | "gold" | "hp" | "stage" | "players" | "reforger";
type StarMap = Record<string, number>;
/**
 * Extra 1★-equivalent bench copies per unit id, not already reflected in star level.
 * Clamped 0–5 in UI/state (at 2★ + 5 extras, one more shop copy → 3★).
 */
type ExtrasMap = Record<string, number>;
type CompBag = Record<string, number>;
type GearTable = Record<string, (Equip | null)[]>;
type SlotMap = Record<string, number>;
type TraitBonus = Record<string, number>;
type ClaimMap = Record<string, boolean | string | undefined>;
type PosMap = Record<string, PosCoord | undefined>;
type CoachNote = string | SuggestedAction;
