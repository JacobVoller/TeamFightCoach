interface HexGeom {
  R: number;
  Wd: number;
  OX: number;
  OY: number;
  cols: number;
  rows: number;
  SW: number;
  SH: number;
  ctr: (r: number, c: number) => PosCoord;
  hex: (x: number, y: number, rad: number) => string;
}

interface FoldState {
  traits: boolean;
  artifacts: boolean;
  [id: string]: boolean;
}

interface StepperOpts {
  resetLabel?: string;
  reset?: boolean;
  step5?: boolean;
  /** Markup placed at the start of the stepper row (e.g. leading icon). */
  before?: string;
  after?: string;
  /** Content under the stepper row (same grid cell as controls). */
  below?: string;
  noMinus1?: boolean;
  noPlus10?: boolean;
  /** Extra +N buttons placed immediately after the single + button. */
  plusSteps?: number[];
}

interface DragPointer {
  from: PosCoord;
  x: number;
  y: number;
  active: boolean;
}

interface SlotDrag {
  unit: string | null;
  n: number;
}

interface RankMatch {
  uid: string;
  owned: boolean;
  rank: number;
}

interface ReforgeCand {
  score: number;
  label: string;
  unitId: string;
  unitName: string;
  eq: Equip | null;
  reason: string;
}
