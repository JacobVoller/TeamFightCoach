interface PlacedUnit {
  id: string;
  pos: PosCoord;
  stars: number;
  items?: Equip[];
}
