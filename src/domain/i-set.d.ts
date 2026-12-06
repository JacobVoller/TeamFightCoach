/** Set data + metadata. */
interface ISet{
  readonly id: SetId;
  readonly name: string;
  readonly number: number;
  readonly units: readonly UnitDef[];
  readonly traits: readonly SetTraitDef[];
  /** Augment catalog for this set. Empty when unset / unsupported. */
  augments(): readonly AugmentDef[];
}
