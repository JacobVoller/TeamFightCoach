interface Equip {
  kind: EquipKind;
  id: string;
}

interface HasGear {
  gear?: GearTable | null;
}
