/* TFT Set 18 — Enchanted Wilds.
   Champions, traits, store strip, and meta live under this set.
   Strategies register against "set18" (see strats/eclipse.ts). */
class Set18Catalog implements SetCatalog {
  readonly id = "set18";
  readonly number = 18;
  readonly name = "Set 18 Enchanted Wilds";

  readonly solar = ["kayle", "sejuani", "leona"];
  readonly lunar = ["diana", "aphelios", "alune"];
  readonly inferno = ["varus", "shen", "amumu"];
  readonly rapidfire = ["kayle", "varus", "aphelios", "xayah"];

  /** Eclipse / Enchanted Wilds roster (patch 18.7). */
  readonly units: UnitDef[] = [
    { id: "kayle", name: "Kayle", cost: 2, traits: ["Solar", "Rapidfire"], ranked: ["rb", "jg", "dcap", "gb", "gs", "red"], sprite: 0 },
    { id: "sejuani", name: "Sejuani", cost: 2, traits: ["Solar", "Juggernaut"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 1 },
    { id: "leona", name: "Leona", cost: 1, traits: ["Solar", "Defender"], ranked: ["gargoyle", "warmog", "visage", "steadfast", "bramble", "vow"], sprite: 2 },
    { id: "varus", name: "Varus", cost: 1, traits: ["Inferno", "Rapidfire"], ranked: ["shojin", "ie", "db", "lunar", "lw", "blue"], sprite: 3 },
    { id: "shen", name: "Shen", cost: 2, traits: ["Inferno", "Defender"], ranked: ["gargoyle", "warmog", "visage", "crown", "bramble", "claw"], sprite: 4 },
    { id: "diana", name: "Diana", cost: 3, traits: ["Lunar", "Ravager", "Vanguard"], ranked: ["spark", "gargoyle", "warmog", "visage", "crown", "steadfast"], sprite: 5 },
    { id: "aphelios", name: "Aphelios", cost: 4, traits: ["Lunar", "Rapidfire"], ranked: ["rb", "ie", "kraken", "db", "gs", "red"], sprite: 6 },
    { id: "amumu", name: "Amumu", cost: 4, traits: ["Inferno", "Juggernaut"], ranked: ["gargoyle", "warmog", "visage", "sunfire", "vow", "crown"], sprite: 7 },
    { id: "alune", name: "Alune", cost: 5, traits: ["Attuned", "Lunar", "Spellweaver"], ranked: ["shojin", "blue", "arch", "void", "helm", "morello"], sprite: 8 },
    { id: "xayah", name: "Xayah", cost: 1, traits: ["Elderwood", "Fae", "Rapidfire"], ranked: ["rb", "ie", "kraken", "db", "gs", "red"], sprite: 9, fallback: true }
  ];

  readonly traits: SetTraitDef[] = [
    { name: "Solar", ids: this.solar, color: "#f0a020" },
    { name: "Lunar", ids: this.lunar, color: "#7d9bff" },
    { name: "Inferno", ids: this.inferno, color: "#e4453a" },
    { name: "Rapidfire", ids: this.rapidfire, color: "#c9a8ff" },
    { name: "Eclipse", ids: [], color: "#ffd24a" },
    { name: "Defender", ids: ["leona", "shen"] },
    { name: "Juggernaut", ids: ["sejuani", "amumu"] },
    { name: "Elderwood", ids: ["xayah"] },
    { name: "Fae", ids: ["xayah"] }
  ];

  /* Store strip order (craft grid keeps global COMPS / ITEMS array order). */
  readonly store: SetStoreOrders = {
    comps: ["rod", "tear", "sword", "bow", "vest", "belt", "cloak", "gloves"],
    specialComps: ["spatula", "pan"],
    specialItems: ["tcrown", "tcape", "tshield"],
    items: [
      "rb", "gargoyle", "warmog", "jg", "visage", "ie", "dcap", "kraken", "db", "shojin",
      "eon", "crown", "gs", "red", "sunfire", "blue", "lw", "hoj", "arch", "bramble",
      "steadfast", "titan", "vow", "claw", "gb", "bt", "nashor",
      "morello", "qss", "sterak", "flail", "void", "helm", "even", "spark", "tg"
    ],
    emblems: [
      "lunar", "rapid", "inferno", "elder", "fae", "blackthorn", "blossom", "primal", "sprykin",
      "hunter", "spell", "invoker", "vanguard", "ravager", "brawler", "exec", "defender", "jugger",
      "coven", "flora"
    ]
  };

  register(): void {
    registerSet({
      id: this.id,
      number: this.number,
      name: this.name,
      units: this.units,
      traits: this.traits,
      store: this.store
    });
  }
}
const set18Catalog = new Set18Catalog();
set18Catalog.register();
