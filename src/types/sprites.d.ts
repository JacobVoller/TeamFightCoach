interface SpriteSheet {
  src: string;
  cols: number;
  rows: number;
}

interface SpriteSheets {
  unit: SpriteSheet;
  comp: SpriteSheet;
  item: SpriteSheet;
}
