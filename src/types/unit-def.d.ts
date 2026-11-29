interface UnitDef {
  id: string;
  name: string;
  cost: number;
  traits: string[];
  ranked: string[];
  sprite: number;
  fallback?: boolean;
}
