/* TFT Set 19 — Prismatic Tour.
   Champions, traits, store strip, and meta live under this set.
   Strategies register against "set19" (see strats/hyperpop-reroll/, ionic.ts, jhin.ts, ionic-jazz.ts).

   SET19_UNLOCK (text only; req/set19-strategy.md, tft.ninja build 19.1.0.6056524, Dec 2 2026).
   These units are NOT in the shop until their quest completes; once done they appear in the next
   shop for that game only. Only Ziggs is freely in the shop.
   - Kobuko: completed item on a 2-star Ziggs.
   - Lulu: 10 Hyperpop casts with Hyperpop active.
   - Tristana: 5 kills with Hyperpop active.
   - Teemo: 900 Hype.
   - Seraphine: reroll 4 times before the Stage 2 carousel.
   - Evelynn: 3 unique K/DA or Renegade champions.
   - Samira: 2 items on a Classical, Renegade, or Trickshot champion.
   - Pyke: level 7 and 85 or more gold at the end of combat.
   - Akali (True Damage, id akalitd): 320 True Damage Bling without K/DA Akali unlocked.
   - Akali (K/DA, id akalikda): 12 unique star levels of K/DA while True Damage Akali is locked.
   - Jinx: level 7 with 3 items on one Ionic Spark or Hitmaker champion.
   - Nasus: 2 items on a Classical champion.
   - Tibbers: 2-star Annie + one item.
   - Smeech: level 9 with 9 or more non-unique traits active.
   - Galio: Bodyguard, Juggernaut, or Frontman traits active at level 7 (exact count not in riot string; verify in game).
   Every stat / placement number quoted in Set 19 strategies is PROVISIONAL (day 1 of patch 19.1). */
class Set19Catalog implements SetCatalog {
  readonly id = "set19";
  readonly number = 19;
  readonly name = "Set 19 Prismatic Tour";
  /** Full Set 19 augment catalog (patch 19.1 / tft.ninja). */
  readonly augments: AugmentDef[] = SET19_AUGMENTS.slice();

  readonly hyperpop = ["ziggs", "kobuko", "lulu", "tristana", "teemo"];
  readonly kda = ["lillia", "neeko", "gragas", "evelynn", "kaisa", "leona19", "akalikda"];
  readonly frontman = ["kobuko", "swain", "elise", "shyvana", "thresh", "galio", "illaoi"]; // Garen is NOT Frontman
  readonly ionicSpark = ["elise", "yunara", "annie", "tibbers", "aurora", "shyvana", "jinx", "gwen", "lux"];
  readonly classical = ["katarina", "nasus", "renata", "samira", "jhin", "thresh", "vladimir"];
  readonly bodyguard = ["kennen", "lillia", "jax", "nasus", "ksante", "tibbers", "leona19"];
  readonly edm = ["jax", "vi"];

  /**
   * Comp A/B/C rosters. Sprites 20–53 = rows 3–6 of assets/units.png
   * (Set 19 shop-style *Square TFT.png tiles from the League wiki Module:TFTUnitData).
   */
  readonly units: UnitDef[] = [
    /* Comp A — Hyperpop — sprites 20–26 */
    // Core BiS (cited): Guinsoo's / JG / Striker's Flail. #4–6 Hyperpop comps (metastats Dec 6 2026): Deathcap / GS / Gunblade.
    { id: "ziggs", name: "Ziggs", cost: 1, traits: ["Hyperpop", "Arcanist", "Swiftstriker"], ranked: ["rb", "jg", "flail", "dcap", "gs", "gb"], sprite: 20, range: 4 },
    // Core BiS: Spirit Visage + 2× Gargoyle. #4–6: Warmog's / Crownguard / Dragon's Claw.
    { id: "kobuko", name: "Kobuko", cost: 1, traits: ["Hyperpop", "Frontman"], ranked: ["visage", "gargoyle", "gargoyle", "warmog", "crown", "claw"], sprite: 21, range: 1 },
    // Parks Teemo BiS (#1–3) until Teemo arrives; #4–6 mirror Teemo Hyperpop alts (Shojin / Void / Deathcap).
    { id: "lulu", name: "Lulu", cost: 2, traits: ["Hyperpop", "Choreographer"], ranked: ["nashor", "jg", "flail", "shojin", "void", "dcap"], sprite: 22, range: 4 },
    // Core BiS (cited): IE / Last Whisper / Shojin. #4–6 Hyperpop comps: Deathblade / Giant Slayer / Rageblade.
    { id: "tristana", name: "Tristana", cost: 2, traits: ["Hyperpop", "Hitmaker"], ranked: ["ie", "lw", "shojin", "db", "gs", "rb"], sprite: 23, range: 4 },
    // Core BiS (cited): Nashor's / JG / Striker's Flail. #4–6 Hyperpop comps: Shojin / Void / Deathcap.
    { id: "teemo", name: "Teemo", cost: 5, traits: ["Hyperpop", "Hype Man"], ranked: ["nashor", "jg", "flail", "shojin", "void", "dcap"], sprite: 24, range: 4 },
    // Leftover tank holder only (after Ziggs→Kobuko→Teemo→Seraphine→Tristana are full)
    { id: "swain", name: "Swain", cost: 3, traits: ["Rock", "Arcanist", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "sunfire", "vow", "crown"], sprite: 25, range: 1 },
    // Leftover tank holder only (after primary Hyperpop holders are full)
    { id: "garen", name: "Garen", cost: 4, traits: ["Synthwave", "Choreographer"], ranked: ["gargoyle", "sterak", "warmog", "visage", "bramble", "steadfast"], sprite: 26, range: 1 },

    /* Comp B — Ionic Spark (+ early bodies) — sprites 27–50 */
    // PROVISIONAL: no cited BiS, tank leftovers only
    { id: "elise", name: "Elise", cost: 1, traits: ["Ionic Spark", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 27, range: 1 },
    // PROVISIONAL: early AD leftovers until Jinx
    { id: "yunara", name: "Yunara", cost: 1, traits: ["Ionic Spark", "Swiftstriker"], ranked: ["rb", "ie", "lw", "gs", "db", "red"], sprite: 28, range: 4 },
    { id: "katarina", name: "Katarina", cost: 1, traits: ["Classical", "Slayer"], ranked: ["ie", "lw", "gs", "db", "rb", "red"], sprite: 29, range: 1 },
    { id: "annie", name: "Annie", cost: 2, traits: ["Ionic Spark", "Arcanist", "Juggernaut"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 30, range: 1 },
    { id: "nasus", name: "Nasus", cost: 2, traits: ["Classical", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 31, range: 1 },
    { id: "lucian", name: "Lucian", cost: 2, traits: ["Jazz", "Hitmaker", "Encore"], ranked: ["ie", "lw", "rb", "gs", "db", "red"], sprite: 32, range: 4 },
    { id: "renata", name: "Renata", cost: 2, traits: ["Classical", "Choreographer"], ranked: ["shojin", "blue", "arch", "morello", "void", "helm"], sprite: 33, range: 4 },
    { id: "lux", name: "Lux", cost: 2, traits: ["Ionic Spark", "Prodigy"], ranked: ["blue", "jg", "dcap", "shojin", "arch", "void"], sprite: 34, range: 4 },
    { id: "tibbers", name: "Tibbers", cost: 3, traits: ["Ionic Spark", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 35, range: 1 },
    { id: "ksante", name: "K'Sante", cost: 3, traits: ["Heartsteel", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 36, range: 1 },
    { id: "galio", name: "Galio", cost: 3, traits: ["Jazz", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 37, range: 1 },
    { id: "aurora", name: "Aurora", cost: 4, traits: ["Ionic Spark", "Renegade"], ranked: ["jg", "eon", "hoj", "ie", "gs", "flail"], sprite: 38, range: 4 },
    // PROVISIONAL: Blitz (Stoneplate / Spirit Visage / Warmog's)
    { id: "shyvana", name: "Shyvana", cost: 4, traits: ["Ionic Spark", "Frontman"], ranked: ["gargoyle", "visage", "warmog"], sprite: 39, range: 1 },
    // PROVISIONAL: Blitz / TFT Flow (Guinsoo's / Infinity Edge / Last Whisper)
    { id: "jinx", name: "Jinx", cost: 4, traits: ["Ionic Spark", "Hitmaker"], ranked: ["rb", "ie", "lw"], sprite: 40, range: 4 },
    { id: "jhin", name: "Jhin", cost: 4, traits: ["Classical", "Encore"], ranked: ["ie", "lw", "db", "flail", "gs", "rb"], sprite: 41, range: 5 },
    { id: "thresh", name: "Thresh", cost: 4, traits: ["Classical", "Frontman"], ranked: ["gargoyle", "visage", "crown", "warmog", "steadfast", "claw"], sprite: 42, range: 1 },
    // PROVISIONAL: holder not stated by Blitz — inference (Blue Buff / Morellonomicon / Void Staff)
    { id: "mel", name: "Mel", cost: 4, traits: ["R&B", "Arcanist"], ranked: ["morello", "shojin", "void", "blue"], sprite: 43, range: 4 },
    { id: "leona19", name: "Leona", cost: 4, traits: ["K/DA", "Bodyguard", "Manager"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 44, range: 1 },
    { id: "gwen", name: "Gwen", cost: 5, traits: ["Ionic Spark", "Melodic Heart"], ranked: ["eon", "hoj", "jg", "ie", "gs", "flail"], sprite: 45, range: 2 },
    { id: "vladimir", name: "Vladimir", cost: 5, traits: ["Classical", "Arcanist"], ranked: ["blue", "morello", "jg", "dcap", "arch", "void"], sprite: 46, range: 2 },
    { id: "missfortune", name: "Miss Fortune", cost: 5, traits: ["8-Bit", "Hitmaker"], ranked: [], sprite: 47, range: 4 },
    { id: "rell", name: "Rell", cost: 5, traits: ["R&B", "Beat Master"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 48, range: 1 },
    { id: "smeech", name: "Smeech", cost: 7, traits: ["Jazz", "Slayer"], ranked: [], sprite: 49, range: 1 },
    { id: "samira", name: "Samira", cost: 2, traits: ["Classical", "Renegade", "Trickshot"], ranked: ["ie", "lw", "rb", "gs", "db", "red"], sprite: 50, range: 4 },

    /* Live-data spec (Dec 2): sprites 51–53 = units.png row 6, cols 2–4 (*Square TFT.png shop tiles) */
    // Core BiS (cited): Shojin / Morellonomicon / Void Staff. #4–6 Hyperpop comps: JG / Blue Buff / Red Buff.
    { id: "seraphine", name: "Seraphine", cost: 2, traits: ["Indie"], ranked: ["shojin", "morello", "void", "jg", "blue", "red"], sprite: 51, range: 4 },
    // DATA GAP: no ranked items in the spec
    { id: "braum", name: "Braum", cost: 3, traits: ["Illbeats", "Juggernaut"], ranked: [], sprite: 52, range: 1 },
    // DATA GAP: no ranked items in the spec
    { id: "yuumi", name: "Yuumi", cost: 4, traits: ["Illbeats", "Encore"], ranked: [], sprite: 53, range: 4 },

    /* K/DA Reroll (req/set19-kda.md) — sprites 63–69 (Square TFT shop tiles from League Wiki) */
    { id: "lillia", name: "Lillia", cost: 1, traits: ["K/DA", "Bodyguard"], ranked: ["warmog", "gargoyle", "steadfast", "claw", "even"], sprite: 63, range: 1 },
    { id: "neeko", name: "Neeko", cost: 1, traits: ["K/DA", "Encore", "Prodigy"], ranked: ["shojin", "jg", "flail", "dcap", "arch", "blue"], sprite: 64, range: 4 },
    { id: "gragas", name: "Gragas", cost: 2, traits: ["K/DA", "Juggernaut"], ranked: ["gargoyle", "visage", "crown", "warmog", "steadfast", "even"], sprite: 65, range: 1 },
    { id: "evelynn", name: "Evelynn", cost: 3, traits: ["K/DA", "Renegade"], ranked: ["jg", "flail", "dcap", "gs", "hoj", "nashor"], sprite: 66, range: 1 },
    { id: "kaisa", name: "Kai'Sa", cost: 3, traits: ["K/DA", "Trickshot"], ranked: ["rb", "kraken", "lw"], sprite: 67, range: 5 },
    { id: "ekko", name: "Ekko", cost: 3, traits: ["True Damage", "Juggernaut", "Prodigy"], ranked: ["even", "warmog", "vow", "crown", "visage", "steadfast"], sprite: 68, range: 1 },
    { id: "akalikda", name: "Akali", cost: 5, traits: ["K/DA"], ranked: ["hoj", "eon", "red", "ie", "sterak", "db"], sprite: 69, range: 1 },

    /* JAXDD (req/set19-jaxdd.md) — sprites 70–73 */
    { id: "jax", name: "Jax", cost: 2, traits: ["EDM", "Bodyguard", "Swiftstriker"], ranked: ["titan", "bt", "shojin", "gs", "eon", "qss"], sprite: 70, range: 1 },
    { id: "kennen", name: "Kennen", cost: 1, traits: ["True Damage", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "tg", "crown", "steadfast"], sprite: 71, range: 1 },
    { id: "vi", name: "Vi", cost: 5, traits: ["EDM", "Juggernaut"], ranked: ["tg", "sterak", "bt", "titan", "hoj", "eon"], sprite: 72, range: 1 },
    { id: "zeri", name: "Zeri", cost: 5, traits: ["Goth", "Swiftstriker"], ranked: ["ie", "shojin", "lw", "gs", "rb", "db"], sprite: 73, range: 4 },

    /* Renegade Reroll (req/set19-renegade-reroll.md) — sprites 74–78 */
    // Core BiS (RR-ACADEMY): Hand of Justice / Edge of Night / Deathblade. Second HoJ is the first fallback (RR-HEXKEY, RR-CODEX).
    { id: "qiyana", name: "Qiyana", cost: 2, traits: ["True Damage", "Renegade"], ranked: ["hoj", "eon", "db", "hoj", "ie", "sterak"], sprite: 74, range: 1 },
    // Thief's Gloves (RR-ACADEMY), then HoJ / Sterak (RR-CODEX).
    { id: "graves", name: "Graves", cost: 4, traits: ["Beach Pop", "Renegade"], ranked: ["tg", "hoj", "sterak", "ie", "lw", "db"], sprite: 75, range: 2 },
    // UNGUIDED: Academy lists no Pyke items. Ranked order is a fallback only.
    { id: "pyke", name: "Pyke", cost: 5, traits: ["Rock", "Renegade"], ranked: ["ie", "lw", "db", "gs", "eon", "hoj"], sprite: 76, range: 1 },
    // UNGUIDED: Academy lists no Akali (True Damage) items. Ranked order is a fallback only.
    { id: "akalitd", name: "Akali", cost: 5, traits: ["True Damage", "Freestyle"], ranked: ["jg", "dcap", "hoj", "nashor", "flail", "gs"], sprite: 77, range: 1 },
    // UNGUIDED: leftover tank items. Academy names Illaoi only as a temporary tank.
    { id: "illaoi", name: "Illaoi", cost: 2, traits: ["Illbeats", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 78, range: 1 }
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
    { name: "Swiftstriker", ids: ["ziggs", "yunara", "jax", "zeri"], color: "#f0a020" },
    // Hitmaker 2/4
    { name: "Hitmaker", ids: ["tristana", "jinx", "lucian", "missfortune"], color: "#e4453a" },
    // Synthwave 1
    { name: "Synthwave", ids: ["garen"], color: "#5ec8ff" },
    // Rock 3/4/5/7
    { name: "Rock", ids: ["swain", "pyke"], color: "#b87333" },
    // Ionic Spark 3/5/7/10
    { name: "Ionic Spark", ids: ["elise", "yunara", "annie", "tibbers", "aurora", "shyvana", "jinx", "gwen", "lux"], color: "#ffd24a" },
    // Melodic Heart 1
    { name: "Melodic Heart", ids: ["gwen"], color: "#ff7ab6" },
    // Juggernaut 2/4/6
    { name: "Juggernaut", ids: ["annie", "braum", "gragas", "ekko", "vi"], color: "#e07a3a" },
    // Renegade 2/3/4/5
    { name: "Renegade", ids: ["aurora", "samira", "evelynn", "qiyana", "graves", "pyke"], color: "#9b59b6" },
    // Bodyguard 2/4/6
    { name: "Bodyguard", ids: ["nasus", "tibbers", "ksante", "leona19", "lillia", "jax", "kennen"], color: "#6bcb77" },
    // 8-Bit 1
    { name: "8-Bit", ids: ["missfortune"], color: "#56cfe1" },
    // Manager 2/3/4
    { name: "Manager", ids: ["leona19"], color: "#48bfe3" },
    // K/DA 3/5/7/10/13/15/21
    { name: "K/DA", ids: this.kda, color: "#f72585" },
    // Classical 2/4/6
    { name: "Classical", ids: this.classical, color: "#d4a373" },
    // Encore 2/4
    { name: "Encore", ids: ["jhin", "lucian", "yuumi", "neeko"], color: "#90e0ef" },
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
    { name: "Trickshot", ids: ["samira", "kaisa"], color: "#f4a261" },
    // Prodigy 2/3/4/5 (Lux)
    { name: "Prodigy", ids: ["lux", "neeko", "ekko"], color: "#48cae4" },
    // Indie 1 (Seraphine)
    { name: "Indie", ids: ["seraphine"], color: "#f6a6ff" },
    // Illbeats 2/3/4 (Braum, Yuumi)
    { name: "Illbeats", ids: ["braum", "yuumi", "illaoi"], color: "#ff8fa3" },
    // Emblem-only trait color entries (champions not in current Set 19 strategy rosters)
    { name: "Beach Pop", ids: ["graves"], color: "#48cae4" },
    { name: "Pentakill", ids: [], color: "#c1121f" },
    { name: "True Damage", ids: ["ekko", "kennen", "qiyana", "akalitd"], color: "#72efdd" },
    // Freestyle 1 (Akali True Damage). Guide: RR-NINJA-UNITS, RR-ACADEMY max cap.
    { name: "Freestyle", ids: ["akalitd"], color: "#ff4d6d" },
    // EDM 2
    { name: "EDM", ids: this.edm, color: "#ff4d6d" },
    // Goth 1 (Zeri)
    { name: "Goth", ids: ["zeri"], color: "#7b2cbf" }
  ];

  /* Hyperpop BiS-forward strip + all 22 Set 19 Prismatic Tour emblems (patch 19.1, Dec 2 2026). */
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
    emblems: [
      "s19-hyperpop", "s19-frontman", "s19-arcanist", "s19-choreographer", "s19-hitmaker",
      "s19-swiftstriker", "s19-ionicspark", "s19-jazz", "s19-bodyguard", "s19-kda",
      "s19-classical", "s19-juggernaut", "s19-slayer", "s19-heartsteel", "s19-illbeats",
      "s19-renegade", "s19-rock", "s19-manager", "s19-prodigy", "s19-beachpop",
      "s19-pentakill", "s19-truedamage"
    ]
  };

  /**
   * Set 19 recipes: shared non-emblem base recipes + 16 Set 19 Spatula/Pan emblem recipes.
   * Sources: EmblemComp.gg (build 19.1, checked Dec 2 2026), League of Legends Wiki
   * (TFT:Ionic_Spark_Emblem), Blitz.gg Set 19 Prismatic Traits & Hyperpop guides.
   * PROVISIONAL: day-1 patch 19.1 data; 6 elusive emblems (Choreographer, Hyperpop, Jazz,
   * Juggernaut, Manager, True Damage) are uncraftable and intentionally absent.
   */
  readonly recipes: ItemRecipe[] = baseRecipes().concat([
    // Spatula + component (8 origins/traits)
    { a: "spatula", b: "tear", result: "s19-beachpop" },
    { a: "spatula", b: "bow", result: "s19-classical" },
    { a: "spatula", b: "vest", result: "s19-heartsteel" },
    { a: "spatula", b: "belt", result: "s19-illbeats" },
    { a: "spatula", b: "cloak", result: "s19-ionicspark" },
    { a: "spatula", b: "rod", result: "s19-kda" },
    { a: "spatula", b: "sword", result: "s19-pentakill" },
    { a: "spatula", b: "gloves", result: "s19-rock" },
    // Frying Pan + component (8 classes)
    { a: "pan", b: "rod", result: "s19-arcanist" },
    { a: "pan", b: "vest", result: "s19-bodyguard" },
    { a: "pan", b: "belt", result: "s19-frontman" },
    { a: "pan", b: "sword", result: "s19-hitmaker" },
    { a: "pan", b: "tear", result: "s19-prodigy" },
    { a: "pan", b: "gloves", result: "s19-renegade" },
    { a: "pan", b: "cloak", result: "s19-slayer" },
    { a: "pan", b: "bow", result: "s19-swiftstriker" }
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
const set19Catalog = new Set19Catalog();
set19Catalog.register();
