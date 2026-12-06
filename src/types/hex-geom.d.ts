interface HexGeom{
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
