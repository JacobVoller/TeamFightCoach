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
  /** Completed generic artifact (premium BiS-quality; not a component recipe). */
  artifact?: boolean;
  /** Combat grants for Store grouping. Emblems / SPECIAL items omit this. */
  stats?: ItemStats;
}