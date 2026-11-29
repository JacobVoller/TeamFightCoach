/* TFT Set 19 — Prismatic Tour.
   Champions, traits, store strip, and meta live under this set.
   Strategies register against "set19" (see strats/default.ts). */
class Set19Catalog implements SetCatalog {
  readonly id = "set19";
  readonly number = 19;
  readonly name = "Set 19 Prismatic Tour";

  readonly hyperpop = ["ziggs", "kobuko", "lulu", "tristana", "teemo"];
  readonly frontman = ["kobuko", "swain", "garen"];

  /** Hyperpop reroll roster (Comp A). Sprite art deferred — fallback chips until Set 19 sheet lands. */
  readonly units: UnitDef[] = [
    { id: "ziggs", name: "Ziggs", cost: 1, traits: ["Hyperpop"], ranked: ["ie", "lw", "shojin", "rb", "gs", "db"], sprite: 0, fallback: true },
    { id: "kobuko", name: "Kobuko", cost: 1, traits: ["Hyperpop", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "bramble", "claw", "sunfire"], sprite: 1, fallback: true },
    { id: "lulu", name: "Lulu", cost: 2, traits: ["Hyperpop"], ranked: ["shojin", "blue", "arch", "morello", "void", "helm"], sprite: 2, fallback: true },
    { id: "tristana", name: "Tristana", cost: 2, traits: ["Hyperpop"], ranked: ["ie", "lw", "shojin", "gs", "db", "red"], sprite: 3, fallback: true },
    { id: "teemo", name: "Teemo", cost: 5, traits: ["Hyperpop"], ranked: ["morello", "shojin", "void", "arch", "blue", "jg"], sprite: 4, fallback: true },
    { id: "swain", name: "Swain", cost: 3, traits: ["Frontman"], ranked: ["gargoyle", "warmog", "visage", "sunfire", "vow", "crown"], sprite: 5, fallback: true },
    { id: "garen", name: "Garen", cost: 4, traits: ["Frontman"], ranked: ["gargoyle", "warmog", "visage", "bramble", "claw", "steadfast"], sprite: 6, fallback: true }
  ];

  readonly traits: SetTraitDef[] = [
    { name: "Hyperpop", ids: this.hyperpop, color: "#ff5ec8" },
    { name: "Frontman", ids: this.frontman, color: "#4ecdc4" }
  ];

  /* Hyperpop BiS-forward strip; no Enchanted Wilds emblems on this set. */
  readonly store: SetStoreOrders = {
    comps: ["rod", "tear", "sword", "bow", "vest", "belt", "cloak", "gloves"],
    specialComps: ["spatula", "pan"],
    specialItems: ["tcrown", "tcape", "tshield"],
    items: [
      "ie", "lw", "shojin", "rb", "gs", "db", "red", "blue", "arch", "morello", "void", "jg",
      "gargoyle", "warmog", "visage", "bramble", "claw", "sunfire", "vow", "crown", "steadfast",
      "dcap", "kraken", "eon", "hoj", "gb", "bt", "nashor", "qss", "sterak", "flail",
      "helm", "even", "spark", "tg", "titan"
    ],
    emblems: []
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
const set19Catalog = new Set19Catalog();
set19Catalog.register();
