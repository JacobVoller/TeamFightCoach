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

/** Pure Hyperpop assignItems unit snapshot. */
interface HyperpopAssignUnit {
  id: string;
  stars: number;
  items: string[];
}

/** Pure Hyperpop assignItems input. */
interface HyperpopAssignInput {
  board: HyperpopAssignUnit[];
  bench: HyperpopAssignUnit[];
  components: string[];
  stage: string;
  sell?: string[];
}

/** Pure Hyperpop assignItems recommendation. */
interface HyperpopAssignRec {
  kind: "craft" | "move" | "field";
  item?: string;
  unit?: string;
  from?: string;
  to?: string;
  note?: string;
  temporary?: boolean;
}
