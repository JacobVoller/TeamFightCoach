/**
 * ISet adapter over legacy SetDef registration.
 */
class SetAdapter implements ISet {

  id: SetId;
  name: string;
  number: number;
  units: UnitDef[];
  traits: SetTraitDef[];
  private _augments: AugmentDef[];

  constructor(def: SetDef) {
    this.id = def.id;
    this.name = def.name;
    this.number = def.number;
    this.units = (def.units || []).slice();
    this.traits = (def.traits || []).slice();
    this._augments = (def.augments || []).slice();
  }

  augments(): readonly AugmentDef[] {
    return this
      ._augments
      .slice();
  }
}

/** Look up an ISet by id. */
function findSetAdapter(setId: SetId): ISet | null {
  const def = allSets().filter((s) => s.id === setId)[0];
  return def
    ? new SetAdapter(def)
    : null;
}
