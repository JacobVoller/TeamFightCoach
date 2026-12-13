/** Running state while ActionCapacity replays a suggestedActions batch in order. */
interface CapacitySim {
  /** Bench comps + worn gear after every earlier action in the batch. */
  st: CoachState;
  /** Bench loot strip as it was when the batch was built (indexes in PLACE.loot refer to it). */
  loot: Equip[];
  /** Loot indexes already consumed by an earlier PLACE in the batch. */
  used: Record<number, boolean>;
}
