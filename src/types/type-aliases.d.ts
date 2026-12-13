/**
 * All ambient `type` aliases for classic global scripts (module: None).
 * Interfaces and classes stay one-per-file; type aliases share this file.
 */

/* —— Domain id brands —— */
type UnitId = string;
type ItemId = string;
type CompId = string;
type EmblemId = string;
type TraitId = string;
type SetId = string;
type StrategyId = string;
type StageId = string;

/* —— Shared maps / primitives —— */
type PosCoord = [number, number];
type EclipsePlan = boolean | null;
type EquipKind = "item" | "comp";
type ItemRole = "CARRY" | "TANK" | "SPECIAL" | "EMBLEM";
type StatKey = "level" | "xp" | "gold" | "hp" | "stage" | "players" | "reforger";
type StarMap = Record<string, number>;
/** Extra 1★-equivalent bench copies per unit id (0–5 in UI/state). */
type ExtrasMap = Record<string, number>;
type CompBag = Record<string, number>;
/** The two Bench sections: components (`comps` bag) and completed items / emblems / artifacts (`loot` strip). */
type BenchSection = "comps" | "loot";
/** The Bench as stored in state: a component bag plus a loot strip. */
type BenchFields = { comps: CompBag; loot: Equip[] };
type GearTable = Record<string, (Equip | null)[]>;
type SlotMap = Record<string, number>;
type TraitBonus = Record<string, number>;
type ClaimMap = Record<string, boolean | string | undefined>;
type PosMap = Record<string, PosCoord | undefined>;
type CoachNote = string | SuggestedAction;
/** Store finished-item group id. */
type StoreItemGroup = "ap" | "ad" | "hybrid" | "tank";

/* —— Actions / craft tokens —— */
type MoveAction =
  | { kind: "item"; from: string; to: string | null; item: string }
  | { kind: "steps"; steps: MoveStep[] }
  | { kind: "tank"; from: string; to: string }
  | { kind: "extras"; from: string; to: string | null; item: string; count: number }
  | { kind: "reforge"; from: string; eq: Equip };

type LexToken =
  | { kind: "unit" | "item" | "comp"; id: string; label: string; playList?: boolean }
  | { kind: "text"; text: string; playList?: boolean };

/* —— Recommendation kinds / narrowings —— */
type RecommendedActionKind =
  | "place"
  | "move"
  | "hold"
  | "buyXp"
  | "roll"
  | "level"
  | "combine"
  | "save"
  | "order"
  | "strategy"
  | "board"
  | "other";

type PlaceRecommendedAction = RecommendedAction & { readonly kind: "place" };
type MoveRecommendedAction = RecommendedAction & { readonly kind: "move" };
type HoldAction = RecommendedAction & { readonly kind: "hold" };
type BuyXpAction = RecommendedAction & { readonly kind: "buyXp" };
type RollAction = RecommendedAction & { readonly kind: "roll" };
type LevelAction = RecommendedAction & { readonly kind: "level" };

/** ActionCapacity replay result for one action: fits, has no free slot, or cannot be simulated (kept as is). */
type CapacityVerdict = "ok" | "full" | "skip";

/** Formatter / classify parameter bag. */
type ActionParams = Record<string, string | number | boolean | null>;

/* —— Engine events —— */
type GameEvent =
  | { readonly type: "HpChanged"; readonly hp: number }
  | { readonly type: "GoldChanged"; readonly gold: number }
  | { readonly type: "XpChanged"; readonly xp: number }
  | { readonly type: "LevelChanged"; readonly level: number }
  | { readonly type: "PlayersChanged"; readonly players: number }
  | { readonly type: "ReforgerChanged"; readonly reforger: number }
  | { readonly type: "StageSet"; readonly stage: StageId }
  | { readonly type: "StageIncrement" }
  | { readonly type: "FlagChanged"; readonly flag: "randomize" | "interestDisabled" | "cheapLevels" | "hideOptionalOrderSteps"; readonly value: boolean }
  | { readonly type: "SetChanged"; readonly setId: SetId; readonly strategyId?: StrategyId }
  | { readonly type: "StrategyChanged"; readonly strategyId: StrategyId }
  | { readonly type: "StarsChanged"; readonly stars: StarMap }
  | { readonly type: "ExtrasChanged"; readonly extras: ExtrasMap }
  | { readonly type: "CompsChanged"; readonly comps: CompBag }
  | { readonly type: "GearChanged"; readonly gear: GearTable }
  | { readonly type: "LootChanged"; readonly loot: Equip[] }
  | { readonly type: "PlacedChanged"; readonly placed: PlacedUnit[] }
  | { readonly type: "UnitPlaced"; readonly unitId: UnitId; readonly pos: PosCoord; readonly stars: number }
  | { readonly type: "UnitMoved"; readonly from: PosCoord; readonly to: PosCoord }
  | { readonly type: "UnitRemoved"; readonly unitId: UnitId }
  | { readonly type: "UnitStarSet"; readonly unitId: UnitId; readonly stars: number; readonly extras?: ExtrasMap; readonly placed?: readonly PlacedUnit[] }
  | { readonly type: "ItemPlaced"; readonly unitId: UnitId; readonly equip: Equip; readonly slot?: number }
  | { readonly type: "ItemRemoved"; readonly unitId: UnitId; readonly slot: number }
  | { readonly type: "ComponentPlaced"; readonly unitId: UnitId; readonly compId: CompId; readonly slot?: number }
  | { readonly type: "ComponentRemoved"; readonly unitId: UnitId; readonly slot: number }
  | { readonly type: "BenchChanged"; readonly comps?: CompBag; readonly loot?: readonly Equip[] }
  /** Full replace — load saved game / RESET only. */
  | { readonly type: "StateReplaced"; readonly state: GameState }
  | { readonly type: "Reset"; readonly keepSet?: boolean };
