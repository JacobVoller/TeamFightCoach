interface ItemDef {
  id: string;
  name: string;
  short: string;
  role: ItemRole;
  a: string | null;
  b: string | null;
  sprite: number;
  emblem?: boolean;
  trait?: string;
}
