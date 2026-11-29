interface CraftResult {
  comps: CompBag;
  gear: GearTable;
  lootAdd: Equip | null;
}

interface PlaceCompResult {
  comps: CompBag;
  gear: GearTable;
}

interface WornCraftPick {
  item: ItemDef;
  slotIndex: number;
  wornId: string;
  rank: number;
}

interface WornCraftResult {
  gear: GearTable;
  item: ItemDef;
  slotIndex: number;
}

type LexToken =
  | { kind: "unit" | "item" | "comp"; id: string; label: string; playList?: boolean }
  | { kind: "text"; text: string; playList?: boolean };

interface CraftUndo {
  comps: CompBag;
  gear: GearTable;
  loot?: Equip[];
  reforger?: string;
}
