/* TFT Set 19 — Prismatic Tour.
   Champions, traits, store strip, and meta live under this set.
   Strategies register against "set19" (see strats/hyperpop-reroll.ts, ionic.ts, jhin.ts). */
class Set19Catalog implements SetCatalog {
  readonly id = "set19";
  readonly number = 19;
  readonly name = "Set 19 Prismatic Tour";

  readonly hyperpop = ["ziggs", "kobuko", "lulu", "tristana", "teemo"];
  readonly frontman = ["kobuko", "swain", "elise", "shyvana", "thresh", "galio"]; // Garen is NOT Frontman
  readonly ionicSpark = ["elise", "yunara", "annie", "tibbers", "aurora", "shyvana", "jinx", "gwen", "lux"];
  readonly classical = ["katarina", "nasus", "renata", "samira", "jhin", "thresh"];

  /** Comp A/B/C rosters. No TFT19 sheet on CDN yet — monogram chips (fallback: true). */
  readonly units: UnitDef[] = [
    /* Comp A — Hyperpop */
    { id: "ziggs", name: "Ziggs", cost: 1, traits: ["Hyperpop", "Arcanist", "Swiftstriker"], ranked: ["ie", "lw", "shojin", "rb", "gs", "db"], sprite: 0, fallback: true },
    { id: "kobuko", name: "Kobuko", cost: 1, traits: ["Hyperpop", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "bramble", "claw", "sunfire"], sprite: 1, fallback: true },
    { id: "lulu", name: "Lulu", cost: 2, traits: ["Hyperpop", "Choreographer"], ranked: ["shojin", "blue", "arch", "morello", "void", "helm"], sprite: 2, fallback: true },
    { id: "tristana", name: "Tristana", cost: 2, traits: ["Hyperpop", "Hitmaker"], ranked: ["ie", "lw", "shojin", "gs", "db", "red"], sprite: 3, fallback: true },
    { id: "teemo", name: "Teemo", cost: 5, traits: ["Hyperpop", "Hype Man"], ranked: ["morello", "shojin", "void", "arch", "blue", "jg"], sprite: 4, fallback: true },
    { id: "swain", name: "Swain", cost: 3, traits: ["Rock", "Arcanist", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "sunfire", "vow", "crown"], sprite: 5, fallback: true },
    { id: "garen", name: "Garen", cost: 4, traits: ["Synthwave", "Choreographer"], ranked: ["gargoyle", "warmog", "visage", "bramble", "claw", "steadfast"], sprite: 6, fallback: true },

    /* Comp B — Ionic Spark (+ early bodies) */
    // PROVISIONAL: no cited BiS, tank leftovers only
    { id: "elise", name: "Elise", cost: 1, traits: ["Ionic Spark", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    // PROVISIONAL: early AD leftovers until Jinx
    { id: "yunara", name: "Yunara", cost: 1, traits: ["Ionic Spark", "Swiftstriker"], ranked: ["rb", "ie", "lw", "gs", "db", "red"], sprite: 0, fallback: true },
    { id: "katarina", name: "Katarina", cost: 1, traits: ["Classical", "Slayer"], ranked: ["ie", "lw", "gs", "db", "rb", "red"], sprite: 0, fallback: true },
    { id: "annie", name: "Annie", cost: 2, traits: ["Ionic Spark", "Arcanist", "Juggernaut"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "nasus", name: "Nasus", cost: 2, traits: ["Classical", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "lucian", name: "Lucian", cost: 2, traits: ["Jazz", "Hitmaker", "Encore"], ranked: ["ie", "lw", "rb", "gs", "db", "red"], sprite: 0, fallback: true },
    { id: "renata", name: "Renata", cost: 2, traits: ["Classical", "Choreographer"], ranked: ["shojin", "blue", "arch", "morello", "void", "helm"], sprite: 0, fallback: true },
    { id: "lux", name: "Lux", cost: 2, traits: ["Ionic Spark", "Prodigy"], ranked: ["blue", "jg", "dcap", "shojin", "arch", "void"], sprite: 0, fallback: true },
    { id: "tibbers", name: "Tibbers", cost: 3, traits: ["Ionic Spark", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "ksante", name: "K'Sante", cost: 3, traits: ["Heartsteel", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "galio", name: "Galio", cost: 3, traits: ["Jazz", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "aurora", name: "Aurora", cost: 4, traits: ["Ionic Spark", "Renegade"], ranked: ["jg", "eon", "hoj", "ie", "gs", "flail"], sprite: 0, fallback: true },
    { id: "shyvana", name: "Shyvana", cost: 4, traits: ["Ionic Spark", "Frontman"], ranked: ["gargoyle", "visage", "warmog", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "jinx", name: "Jinx", cost: 4, traits: ["Ionic Spark", "Hitmaker"], ranked: ["rb", "ie", "lw", "red", "gs", "db"], sprite: 0, fallback: true },
    { id: "jhin", name: "Jhin", cost: 4, traits: ["Classical", "Encore"], ranked: ["lw", "ie", "db", "flail", "gs", "rb"], sprite: 0, fallback: true },
    { id: "thresh", name: "Thresh", cost: 4, traits: ["Classical", "Frontman"], ranked: ["crown", "gargoyle", "visage", "warmog", "steadfast", "claw"], sprite: 0, fallback: true },
    // PROVISIONAL: holder/order not confirmed on Blitz/TFT Flow text — leftover AP sink after Jhin
    { id: "mel", name: "Mel", cost: 4, traits: ["R&B", "Arcanist"], ranked: ["blue", "jg", "void", "morello", "dcap", "arch"], sprite: 0, fallback: true },
    { id: "leona19", name: "Leona", cost: 4, traits: ["K/DA", "Bodyguard", "Manager"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "gwen", name: "Gwen", cost: 5, traits: ["Ionic Spark", "Melodic Heart"], ranked: ["eon", "hoj", "jg", "ie", "gs", "flail"], sprite: 0, fallback: true },
    { id: "vladimir", name: "Vladimir", cost: 5, traits: ["Classical", "Arcanist"], ranked: ["blue", "jg", "dcap", "arch", "morello", "void"], sprite: 0, fallback: true },
    { id: "missfortune", name: "Miss Fortune", cost: 5, traits: ["8-Bit", "Hitmaker"], ranked: [], sprite: 0, fallback: true },
    { id: "rell", name: "Rell", cost: 5, traits: ["R&B", "Beat Master"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 0, fallback: true },
    { id: "smeech", name: "Smeech", cost: 7, traits: ["Jazz", "Slayer"], ranked: [], sprite: 0, fallback: true },
    { id: "samira", name: "Samira", cost: 2, traits: ["Classical", "Renegade", "Trickshot"], ranked: ["ie", "lw", "rb", "gs", "db", "red"], sprite: 0, fallback: true }
  ];

  readonly traits: SetTraitDef[] = [
    // Hyperpop 2/3/4/5
    { name: "Hyperpop", ids: this.hyperpop, color: "#ff5ec8" },
    // Hype Man 1
    { name: "Hype Man", ids: ["teemo"], color: "#ff9ad5" },
    // Frontman 2/4/6 — Garen excluded
    { name: "Frontman", ids: this.frontman, color: "#4ecdc4" },
    // Choreographer 2/3/4/5
    { name: "Choreographer", ids: ["lulu", "garen", "renata"], color: "#c9a8ff" },
    // Arcanist 2/4/6
    { name: "Arcanist", ids: ["ziggs", "swain", "annie", "mel", "vladimir"], color: "#7d9bff" },
    // Swiftstriker 2/3/4/5
    { name: "Swiftstriker", ids: ["ziggs", "yunara"], color: "#f0a020" },
    // Hitmaker 2/4
    { name: "Hitmaker", ids: ["tristana", "jinx", "lucian", "missfortune"], color: "#e4453a" },
    // Synthwave 1
    { name: "Synthwave", ids: ["garen"], color: "#5ec8ff" },
    // Rock 3/4/5/7
    { name: "Rock", ids: ["swain"], color: "#b87333" },
    // Ionic Spark 3/5/7/10
    { name: "Ionic Spark", ids: ["elise", "yunara", "annie", "tibbers", "aurora", "shyvana", "jinx", "gwen", "lux"], color: "#ffd24a" },
    // Melodic Heart 1
    { name: "Melodic Heart", ids: ["gwen"], color: "#ff7ab6" },
    // Juggernaut 2/4/6
    { name: "Juggernaut", ids: ["annie"], color: "#e07a3a" },
    // Renegade 2/3/4/5
    { name: "Renegade", ids: ["aurora", "samira"], color: "#9b59b6" },
    // Bodyguard 2/4/6
    { name: "Bodyguard", ids: ["nasus", "tibbers", "ksante", "leona19"], color: "#6bcb77" },
    // 8-Bit 1
    { name: "8-Bit", ids: ["missfortune"], color: "#56cfe1" },
    // Manager 2/3/4
    { name: "Manager", ids: ["leona19"], color: "#48bfe3" },
    // K/DA 3/5/7/10/13/15/21
    { name: "K/DA", ids: ["leona19"], color: "#f72585" },
    // Classical 2/4/6
    { name: "Classical", ids: this.classical, color: "#d4a373" },
    // Encore 2/4
    { name: "Encore", ids: ["jhin", "lucian"], color: "#90e0ef" },
    // Jazz 2/3/4
    { name: "Jazz", ids: ["lucian", "galio", "smeech"], color: "#80ed99" },
    // Heartsteel 1/3/5/7
    { name: "Heartsteel", ids: ["ksante"], color: "#adb5bd" },
    // R&B 1/2
    { name: "R&B", ids: ["mel", "rell"], color: "#bb8fce" },
    // Beat Master 1
    { name: "Beat Master", ids: ["rell"], color: "#a3b18a" },
    // Slayer 2/4/6
    { name: "Slayer", ids: ["katarina", "smeech"], color: "#c1121f" },
    // Trickshot 2/3/4
    { name: "Trickshot", ids: ["samira"], color: "#f4a261" },
    // Prodigy (Lux early body)
    { name: "Prodigy", ids: ["lux"], color: "#48cae4" }
  ];

  /* Hyperpop BiS-forward strip; no emblems required for these boards. */
  readonly store: SetStoreOrders = {
    comps: ["rod", "tear", "sword", "bow", "vest", "belt", "cloak", "gloves"],
    specialComps: ["spatula", "pan"],
    specialItems: ["artifact", "tcrown", "tcape", "tshield"],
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
