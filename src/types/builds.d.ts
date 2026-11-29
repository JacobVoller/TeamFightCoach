interface BuildRow {
  unit: string;
  unitName: string;
  have: boolean;
  item: ItemDef;
  note: string;
  off: string | null;
}

interface PlaceRow {
  comp: string;
  unit: string;
  why: string;
  loot?: number;
}

interface SuggestBuildsResult {
  builds: BuildRow[];
  places: PlaceRow[];
  pickLine: string | null;
}
