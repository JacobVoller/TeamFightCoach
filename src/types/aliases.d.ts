/** Shared type aliases for classic global scripts (module: None). */

type PosCoord = [number, number];
type EclipsePlan = boolean | null;
type EquipKind = "item" | "comp";
type ItemRole = "CARRY" | "TANK" | "SPECIAL" | "EMBLEM";
type StatKey = "level" | "xp" | "gold" | "hp" | "stage" | "players" | "reforger";
type StarMap = Record<string, number>;
type CompBag = Record<string, number>;
type GearTable = Record<string, (Equip | null)[]>;
type SlotMap = Record<string, number>;
type TraitBonus = Record<string, number>;
type ClaimMap = Record<string, boolean | string | undefined>;
type PosMap = Record<string, PosCoord | undefined>;
type CoachNote = string | SuggestedAction;
