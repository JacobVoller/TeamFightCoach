/* TFT Set 18 — Enchanted Wilds.
   Champions, traits, store strip, and meta live under this set.
   Strategies register against "set18" (see strats/eclipse.ts, strats/teemo.ts). */
class Set18Catalog implements SetCatalog {
  readonly id = "set18";
  readonly number = 18;
  readonly name = "Set 18 Enchanted Wilds";
  /** Set 18 augment catalog not wired — empty list (not throw). */
  readonly augments: AugmentDef[] = [];

  readonly solar = ["kayle", "sejuani", "leona"];
  readonly lunar = ["diana", "aphelios", "alune"];
  readonly inferno = ["varus", "shen", "amumu"];
  readonly rapidfire = ["kayle", "varus", "aphelios", "xayah"];

  /** Eclipse / Enchanted Wilds roster (patch 18.7). Solar then Inferno (Shen 4th), then Lunar / Xayah, then Teemo Reroll units. */
  readonly units: UnitDef[] = [
    { id: "kayle", name: "Kayle", cost: 2, traits: ["Solar", "Rapidfire"], ranked: ["rb", "jg", "dcap", "gb", "gs", "red"], sprite: 0 },
    { id: "sejuani", name: "Sejuani", cost: 2, traits: ["Solar", "Juggernaut"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 1 },
    { id: "leona", name: "Leona", cost: 1, traits: ["Solar", "Defender"], ranked: ["gargoyle", "warmog", "visage", "steadfast", "bramble", "vow"], sprite: 2 },
    { id: "shen", name: "Shen", cost: 2, traits: ["Inferno", "Defender"], ranked: ["gargoyle", "warmog", "visage", "crown", "bramble", "claw"], sprite: 4 },
    { id: "varus", name: "Varus", cost: 1, traits: ["Inferno", "Rapidfire"], ranked: ["shojin", "ie", "db", "lunar", "lw", "blue"], sprite: 3 },
    { id: "amumu", name: "Amumu", cost: 4, traits: ["Inferno", "Juggernaut"], ranked: ["gargoyle", "warmog", "visage", "sunfire", "vow", "crown"], sprite: 7 },
    { id: "diana", name: "Diana", cost: 3, traits: ["Lunar", "Ravager", "Vanguard"], ranked: ["spark", "gargoyle", "warmog", "visage", "crown", "steadfast"], sprite: 5 },
    { id: "aphelios", name: "Aphelios", cost: 4, traits: ["Lunar", "Rapidfire"], ranked: ["rb", "ie", "kraken", "db", "gs", "red"], sprite: 6 },
    { id: "alune", name: "Alune", cost: 5, traits: ["Attuned", "Lunar", "Spellweaver"], ranked: ["shojin", "blue", "arch", "void", "helm", "morello"], sprite: 8 },
    { id: "xayah", name: "Xayah", cost: 1, traits: ["Elderwood", "Fae", "Rapidfire"], ranked: ["rb", "ie", "kraken", "db", "gs", "red"], sprite: 9 },
    /* Teemo Reroll units — teemo18/kobuko18 avoid Set 19 id collisions. Sprites 10–19 = row 2 of units.png. */
    { id: "teemo18", name: "Teemo", cost: 2, traits: ["Sprykin", "Invoker"], ranked: ["jg", "shojin", "flail", "dcap", "blue", "gb"], sprite: 10 },
    { id: "alistar", name: "Alistar", cost: 2, traits: ["Elderwood", "Brawler"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 11 },
    { id: "leblanc", name: "LeBlanc", cost: 2, traits: ["Elderwood", "Spellweaver"], ranked: ["blue", "dcap", "shojin", "void", "jg", "arch"], sprite: 12 },
    { id: "kobuko18", name: "Kobuko", cost: 1, traits: ["Sprykin", "Brawler"], ranked: ["warmog", "gargoyle", "visage", "sunfire", "bramble", "claw"], sprite: 13 },
    { id: "veigar", name: "Veigar", cost: 1, traits: ["Blackthorn", "Sprykin", "Spellweaver"], ranked: ["blue", "jg", "dcap", "shojin", "arch", "void"], sprite: 14 },
    { id: "hecarim", name: "Hecarim", cost: 3, traits: ["Elderwood", "Vanguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "bramble"], sprite: 15 },
    { id: "morgana", name: "Morgana", cost: 4, traits: ["Coven", "Invoker"], ranked: ["helm", "morello", "void", "shojin", "blue", "arch"], sprite: 16 },
    { id: "sentinel", name: "Sentinel", cost: 4, traits: ["Riftbeast", "Vanguard", "Invoker"], ranked: ["gargoyle", "visage", "vow", "warmog", "crown", "sunfire"], sprite: 17 },
    { id: "rammus", name: "Rammus", cost: 3, traits: ["Sprykin", "Defender"], ranked: ["gargoyle", "crown", "visage", "warmog", "claw", "sunfire"], sprite: 18 },
    { id: "kogmaw", name: "Kog'Maw", cost: 3, traits: ["Caustic", "Adaptor", "Invoker"], ranked: [], sprite: 19 }
  ];

  readonly traits: SetTraitDef[] = [
    { name: "Solar", ids: this.solar, color: "#f0a020" },
    { name: "Lunar", ids: this.lunar, color: "#7d9bff" },
    { name: "Inferno", ids: this.inferno, color: "#e4453a" },
    { name: "Rapidfire", ids: this.rapidfire, color: "#c9a8ff" },
    { name: "Eclipse", ids: [], color: "#ffd24a" },
    { name: "Defender", ids: ["leona", "shen", "rammus"] }, // 2 / 4 / 6
    { name: "Juggernaut", ids: ["sejuani", "amumu"] },
    { name: "Elderwood", ids: ["xayah", "alistar", "leblanc", "hecarim"] }, // 3 / 5 / 7 / 9 / 11
    { name: "Fae", ids: ["xayah"] },
    { name: "Sprykin", ids: ["teemo18", "kobuko18", "veigar", "rammus"], color: "#8fd16a" }, // 3 / 5 / 7
    { name: "Invoker", ids: ["teemo18", "morgana", "sentinel", "kogmaw"], color: "#5ec8ff" }, // 2 / 3 / 4 / 5
    { name: "Brawler", ids: ["kobuko18", "alistar"] }, // 2 / 4 / 6
    { name: "Spellweaver", ids: ["alune", "veigar", "leblanc"] }, // 2 / 4 / 6
    { name: "Vanguard", ids: ["diana", "hecarim", "sentinel"] }, // 2 / 4 / 6
    { name: "Coven", ids: ["morgana"] },
    { name: "Riftbeast", ids: ["sentinel"] },
    { name: "Blackthorn", ids: ["veigar"] }
  ];

  /* Store strip order (craft grid keeps global COMPS / ITEMS array order). */
  readonly store: SetStoreOrders = {
    comps: ["rod", "tear", "sword", "bow", "vest", "belt", "cloak", "gloves"],
    specialComps: ["spatula", "pan"],
    specialItems: ["artifact", "tcrown", "tcape", "tshield"],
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

  /** Set 18 recipes: shared non-emblem base recipes + 16 Set 18 Spatula/Pan emblem recipes. */
  readonly recipes: ItemRecipe[] = baseRecipes().concat([
    // Spatula + component (8 origins)
    { a: "spatula", b: "tear", result: "lunar" },
    { a: "spatula", b: "bow", result: "inferno" },
    { a: "spatula", b: "vest", result: "elder" },
    { a: "spatula", b: "sword", result: "fae" },
    { a: "spatula", b: "belt", result: "blackthorn" },
    { a: "spatula", b: "rod", result: "blossom" },
    { a: "spatula", b: "gloves", result: "primal" },
    { a: "spatula", b: "cloak", result: "sprykin" },
    // Frying Pan + component (8 classes)
    { a: "pan", b: "bow", result: "rapid" },
    { a: "pan", b: "sword", result: "hunter" },
    { a: "pan", b: "rod", result: "spell" },
    { a: "pan", b: "tear", result: "invoker" },
    { a: "pan", b: "vest", result: "vanguard" },
    { a: "pan", b: "cloak", result: "ravager" },
    { a: "pan", b: "belt", result: "brawler" },
    { a: "pan", b: "gloves", result: "exec" }
  ]);

  register(): void {
    registerSet({
      id: this.id,
      number: this.number,
      name: this.name,
      units: this.units,
      traits: this.traits,
      store: this.store,
      recipes: this.recipes,
      augments: this.augments
    });
  }
}
const set18Catalog = new Set18Catalog();
set18Catalog.register();
