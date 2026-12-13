/* Shared numeric domain constants (no magic numbers in strategies / gear / board). */

/** Item not on unit BiS list / unknown equip rank. */
var ITEM_RANK_NONE = 999;

/** Unit missing from BOARD_PRIO sort — sort last. */
var BOARD_PRIO_NONE = 99;

/** Holder-score tiers (lower is better). */
var HOLDER_SCORE_RANKED_BASE = 100;
var HOLDER_SCORE_PRIO_STEP = 20;
var HOLDER_SCORE_STAR_STEP = 35;
var HOLDER_SCORE_UNRANKED = 1000;
var HOLDER_SCORE_NEUTRAL = 1500;
var HOLDER_SCORE_WRONG_ROLE = 2000;

/** Economy interest / roll floors. */
var GOLD_INTEREST = 50;
var GOLD_ROLL_FLOOR = 40;
var GOLD_SAVE_MID = 30;
var GOLD_SAVE_LOW = 20;

/** HP pressure cutoffs. */
var HP_FULL = 100;
var HP_CRITICAL = 30;
var HP_SOFT = 40;
var HP_LATE_CUT = 50;
var HP_MID = 70;
var HP_ALLIN_CUT = 101;

/** Common board / tip helpers. */
var BOARD_CAP_HINT = 13;
var TIP_SCORE_BASE = 1000;
/** Fallback ITEM_PRIO index when unit is missing from the list. */
var ITEM_PRIO_FALLBACK = 19;
/** Extras-buy scoring (higher fodder / shop-hit weight). */
var EXTRAS_SCORE_SHOP = 100;
var EXTRAS_SCORE_BASE = 50;
/** Craft-partner search: no candidate yet. */
var CRAFT_SCORE_NONE = 9999;
/** Bench loot / inventory hard cap. */
var LOOT_CAP = 40;
/** Max copies of one component on the bench. */
var COMP_BENCH_CAP = 10;
/** 8-bit channel mask (RGB parse). */
var BYTE_MASK = 255;
/** Bit shift for red channel in 0xRRGGBB. */
var RGB_RED_SHIFT = 16;
/** Debounce before auto-bumping stage after HP edit (ms). */
var HP_STAGE_BUMP_MS = 2000;
/** Reforge candidate scores (higher = prefer first). */
var REFORGE_SCORE_JUNK_COMP = 45;
var REFORGE_SCORE_WRONG_ROLE = 90;
var REFORGE_SCORE_STUCK = 55;
var REFORGE_SCORE_OFF_PLAN = 70;
var REFORGE_SCORE_DUPE = 85;
/** Comp holder score when the unit has no BiS/fallback that uses the component. */
var COMP_HOLDER_SCORE_NONE = 100000;
/** Comp holder score weights / fallbacks (lower total is better).
 *  Holder priority (itemPrioFor) dominates in-unit BiS rank so Ziggs #2 BiS beats Tristana #1. */
var COMP_HOLDER_PRIO_WEIGHT = 10000;
var COMP_HOLDER_BIS_WEIGHT = 1000;
var COMP_HOLDER_TIE_WEIGHT = 20;
var COMP_HOLDER_TIE_FALLBACK = 50;
/** Board slot key when the unit is not on `placed`. */
var BOARD_SLOT_MISSING = 999;
/** Finished-item destRank packing (score × weight + tie × weight + slot). */
var DEST_RANK_SCORE_WEIGHT = 10000;
var DEST_RANK_TIE_WEIGHT = 100;
var DEST_RANK_TIE_FALLBACK = 99;

/** Stage / round structure (carousel + special rounds are skipped). */
var STAGE_MIN = 2;
var STAGE_MAX = 7;
var ROUND_MIN = 1;
var ROUND_MAX = 7;
/** Carousel round — skipped / normalized to the next playable round. */
var ROUND_CAROUSEL = 4;
/** Special / treasure round — skipped; at STAGE_MAX maps to last playable round. */
var ROUND_SPECIAL = 7;
/** Last playable round index within a stage (after skipping carousel/special). */
var ROUND_LAST_PLAYABLE = 6;
/** Interest: 1 gold per INTEREST_GOLD_PER held, capped at INTEREST_GOLD_MAX. */
var INTEREST_GOLD_PER = 10;
var INTEREST_GOLD_MAX = 5;
/** Guard when scanning forward for the next playable stage id. */
var STAGE_BUMP_GUARD = 20;
/** Player level bounds. */
var LEVEL_MIN = 1;
var LEVEL_MAX = 10;
/** Free XP granted at the end of each round (TFT). */
var XP_PER_ROUND = 2;
/** Lobby player count bounds. */
var PLAYERS_MIN = 2;
var PLAYERS_MAX = 8;
/** Finished-item / component gear slot indexes (0..GEAR_SLOT_MAX). */
var GEAR_SLOT_MAX = 2;
/** Pieces one unit can wear (items, emblems, artifacts and components all count; Thief's Gloves fills every slot). */
var GEAR_SLOTS = 3;
/** parseInt radix for stage/round tokens. */
var PARSE_INT_RADIX = 10;
