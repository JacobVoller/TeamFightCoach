/** Structured Hyperpop preferred-component pick (no display strings). */
interface HyperpopComponentPick {
  compId: string;
  score: number;
  reasonCode: string;
  params: { itemId: string; unitId: string; compId: string };
}
