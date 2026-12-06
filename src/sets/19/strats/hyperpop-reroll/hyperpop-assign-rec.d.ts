/** Pure Hyperpop assignItems recommendation. */
interface HyperpopAssignRec{
  kind: "craft" | "move" | "field";
  item?: string;
  unit?: string;
  from?: string;
  to?: string;
  note?: string;
  temporary?: boolean;
}
