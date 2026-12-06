/**
 * Mechanical split: hyperpop-reroll.ts → policy modules + slim strategy.
 */
import fs from "fs";
import path from "path";

const ROOT = path.join(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src/sets/19/strats/hyperpop-reroll/hyperpop-reroll.ts");

const METHOD_MAP = {
  leveling: ["saveLine", "buyXpLine", "rollUntilLine", "orderLines", "decide"],
  pivot: [
    "ionicOpenerReady",
    "jhinOpenerReady",
    "pivotReason",
    "jazzPivotReason",
    "eclipsePlan",
    "star3Target",
    "traitCounts"
  ],
  components: [
    "isTankComp",
    "compBuildsAnyBis",
    "compBuildsNextBis",
    "compHolderPrio",
    "boardSlotKey",
    "compHolderScore",
    "bestHolder",
    "compMoveDest",
    "reversesAfterEquip",
    "suggestBuilds",
    "placeCompWhy",
    "combineWhy"
  ],
  items: [
    "itemPrioFor",
    "isPrimaryItemHolder",
    "isCarryItemHolder",
    "allowsDuplicateItem",
    "maxItemCopies",
    "wornItemCopies",
    "completedItemCount",
    "primariesFullForLeftovers",
    "unitAcceptsItem",
    "holdsItemAtCap",
    "isDamageItem",
    "isTankItem",
    "assignItems",
    "assignItemsFromState",
    "holderBisList",
    "holderKeepsItem",
    "nextMissingBis",
    "reforgerCount",
    "cloneEquipState",
    "applyCompPlace",
    "applyGearMove",
    "canMoveItem",
    "ziggsCompletedCount",
    "needsKobukoUnlockItem",
    "ziggsKeepsEarlyAp",
    "kobukoCompletedCount",
    "kobukoKeepsItemsUntilFull",
    "canHoldEmblemTrait",
    "emblemBonus",
    "itemRank",
    "upgradeOff",
    "holderScore",
    "emblemCandidates",
    "emblemAction",
    "completedLootAction",
    "emblemWhy",
    "itemDest",
    "relocateDest",
    "rankedWhy",
    "placeItemWhy",
    "moveItemWhy",
    "swapOffClause",
    "itemNotes"
  ],
  strategy: [
    "traitIds",
    "selectForBoard",
    "suggestedBoardIds",
    "onSuggestedBoard",
    "suggestPositions",
    "placementNotes",
    "onBoard",
    "hasLunarEmblem",
    "suggestedActions"
  ]
};

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function extractMethodsByLine(source) {
  const lines = source.split("\n");
  const start = lines.findIndex((l) => l.startsWith("class Set19HyperpopRerollStrategy"));
  const end = lines.findIndex((l) => l.startsWith("const set19HyperpopRerollStrategy"));
  const methods = {};
  let i = start + 1;
  while (i < end) {
    const m = lines[i].match(/^  ([a-zA-Z_$][\w$]*)\s*\(/);
    if (!m) {
      i += 1;
      continue;
    }
    const name = m[1];
    let depth = 0;
    let j = i;
    let started = false;
    for (; j < end; j++) {
      for (const ch of lines[j]) {
        if (ch === "{") {
          depth += 1;
          started = true;
        } else if (ch === "}") {
          depth -= 1;
        }
      }
      if (started && depth === 0) {
        j += 1;
        break;
      }
    }
    methods[name] = lines.slice(i, j).join("\n");
    i = j;
  }
  return { methods, lines, classStart: start, classEnd: end };
}

function rewriteMethodBody(text, policyVar) {
  let out = text;
  const constFields = [
    "STAR3",
    "BOARD_PRIO",
    "ITEM_PRIO",
    "PRIMARY_ITEM_HOLDERS",
    "LEFTOVER_ITEM_HOLDERS",
    "FRONT",
    "TANK_IDS",
    "CARRY_IDS",
    "EARLY_CARRY",
    "DAMAGE_ITEM_IDS",
    "TANK_ITEM_IDS",
    "TANK_COMP_IDS",
    "HOLDER_TIEBREAK",
    "BIS",
    "ZIGGS_TEEMO_HANDOFF",
    "TARGET_TRAITS"
  ];
  for (const f of constFields) {
    out = out.replace(
      new RegExp(`set19HyperpopRerollStrategy\\.${f}\\b`, "g"),
      `hyperpopRerollConstants.${f}`
    );
  }
  const replacePolicy = (varName, fns) => {
    for (const fn of fns) {
      out = out.replace(
        new RegExp(`set19HyperpopRerollStrategy\\.${fn}\\b`, "g"),
        `${varName}.${fn}`
      );
    }
  };
  replacePolicy("hyperpopLevelingPolicy", METHOD_MAP.leveling);
  replacePolicy("hyperpopPivotPolicy", METHOD_MAP.pivot);
  replacePolicy("hyperpopComponentsPolicy", METHOD_MAP.components);
  replacePolicy("hyperpopItemsPolicy", METHOD_MAP.items);

  if (policyVar === "items") {
    out = out.replace(/\bconst strat = set19HyperpopRerollStrategy;/g, "const strat = hyperpopItemsPolicy;");
    out = out.replace(/\bconst stratSb = set19HyperpopRerollStrategy;/g, "const stratSb = hyperpopItemsPolicy;");
    out = out.replace(/\bconst stratDest = set19HyperpopRerollStrategy;/g, "const stratDest = hyperpopItemsPolicy;");
  }
  return out;
}

function policyFile(policyName, className, methodNames, extracted) {
  const varName = `hyperpop${cap(policyName)}Policy`;
  const parts = [`/* Hyperpop Reroll ${policyName} policy (Phase 3 Step 1b). */`, `class ${className} {`];
  for (const fn of methodNames) {
    if (!extracted[fn]) throw new Error(`missing method ${fn} for ${policyName}`);
    const body = rewriteMethodBody(extracted[fn], policyName);
    // method bodies are indented with 2 spaces; keep as class methods
    parts.push(body);
    parts.push("");
  }
  parts.push("}");
  parts.push(`var ${varName} = new ${className}();`);
  parts.push("");
  return parts.join("\n");
}

function forwardMethod(name, body) {
  const m = body.match(/^  ([a-zA-Z_$][\w$]*)\s*\(([\s\S]*?)\)\s*(?::[\s\S]*?)?\s*\{/);
  if (!m) throw new Error("forward sig: " + name);
  const policy = METHOD_MAP.leveling.includes(name)
    ? "hyperpopLevelingPolicy"
    : METHOD_MAP.pivot.includes(name)
      ? "hyperpopPivotPolicy"
      : METHOD_MAP.components.includes(name)
        ? "hyperpopComponentsPolicy"
        : "hyperpopItemsPolicy";
  return `  ${m[1]}(${m[2]}) {
    return ${policy}.${m[1]}(${m[2]});
  }`;
}

const source = fs.readFileSync(SRC, "utf8");
const { methods, lines, classStart, classEnd } = extractMethodsByLine(source);
console.log("extracted", Object.keys(methods).length);

const headerEnd = source.indexOf("class Set19HyperpopRerollStrategy");
const fileHeader = source.slice(0, headerEnd);

const fieldLines = [];
for (let i = classStart + 1; i < classEnd; i++) {
  const line = lines[i];
  if (/^  ([a-zA-Z_$][\w$]*)\s*\(/.test(line)) break;
  if (/^  (id|name) =/.test(line)) continue;
  if (line.trim() === "") continue;
  fieldLines.push(line);
}
// trim trailing blank / comments before first method — keep only STAR3..ZIGGS block
const fieldStart = fieldLines.findIndex((l) => l.includes("STAR3:"));
const fieldBlock = fieldLines.slice(fieldStart).filter((l) => !l.includes("itemPrioFor"));

const constantsTs = `/** Hyperpop Reroll static tables (BiS, prio, holder tie-break). */
class HyperpopRerollConstants {
${fieldBlock.join("\n")}
}
var hyperpopRerollConstants = new HyperpopRerollConstants();
`;

const policyDir = path.join(ROOT, "src/sets/19/strats/hyperpop-reroll/policies");
fs.writeFileSync(path.join(policyDir, "constants.ts"), constantsTs);

fs.writeFileSync(
  path.join(policyDir, "leveling.ts"),
  policyFile("leveling", "HyperpopLevelingPolicy", METHOD_MAP.leveling, methods)
);

let pivotSrc = policyFile("pivot", "HyperpopPivotPolicy", METHOD_MAP.pivot, methods);
pivotSrc = pivotSrc.replace(
  "}\nvar hyperpopPivotPolicy",
  `  questUnitIds(): readonly UnitId[] {
    return ["lulu", "tristana", "teemo", "seraphine"];
  }
}
var hyperpopPivotPolicy`
);
pivotSrc += `
function hyperpopQuestUnitIds(): readonly UnitId[] {
  return hyperpopPivotPolicy.questUnitIds();
}
`;
fs.writeFileSync(path.join(policyDir, "pivot.ts"), pivotSrc);

fs.writeFileSync(
  path.join(policyDir, "items.ts"),
  policyFile("items", "HyperpopItemsPolicy", METHOD_MAP.items, methods)
);
fs.writeFileSync(
  path.join(policyDir, "components.ts"),
  policyFile("components", "HyperpopComponentsPolicy", METHOD_MAP.components, methods)
);

const constExpose = `
  get STAR3() { return hyperpopRerollConstants.STAR3; }
  get BOARD_PRIO() { return hyperpopRerollConstants.BOARD_PRIO; }
  get ITEM_PRIO() { return hyperpopRerollConstants.ITEM_PRIO; }
  get PRIMARY_ITEM_HOLDERS() { return hyperpopRerollConstants.PRIMARY_ITEM_HOLDERS; }
  get LEFTOVER_ITEM_HOLDERS() { return hyperpopRerollConstants.LEFTOVER_ITEM_HOLDERS; }
  get FRONT() { return hyperpopRerollConstants.FRONT; }
  get TANK_IDS() { return hyperpopRerollConstants.TANK_IDS; }
  get CARRY_IDS() { return hyperpopRerollConstants.CARRY_IDS; }
  get EARLY_CARRY() { return hyperpopRerollConstants.EARLY_CARRY; }
  get DAMAGE_ITEM_IDS() { return hyperpopRerollConstants.DAMAGE_ITEM_IDS; }
  get TANK_ITEM_IDS() { return hyperpopRerollConstants.TANK_ITEM_IDS; }
  get TANK_COMP_IDS() { return hyperpopRerollConstants.TANK_COMP_IDS; }
  get HOLDER_TIEBREAK() { return hyperpopRerollConstants.HOLDER_TIEBREAK; }
  get BIS() { return hyperpopRerollConstants.BIS; }
  get ZIGGS_TEEMO_HANDOFF() { return hyperpopRerollConstants.ZIGGS_TEEMO_HANDOFF; }
`;

const allMoved = [
  ...METHOD_MAP.leveling,
  ...METHOD_MAP.pivot,
  ...METHOD_MAP.components,
  ...METHOD_MAP.items
];
const forwards = allMoved.map((n) => forwardMethod(n, methods[n])).join("\n");

// Instance fields between traitIds method and selectForBoard (HYPERPOP, POS_*, TARGET_TRAITS)
const betweenTraits = [];
let inFields = false;
for (let i = classStart + 1; i < classEnd; i++) {
  if (lines[i].match(/^  traitIds\(/)) inFields = true;
  if (!inFields) continue;
  if (lines[i].match(/^  selectForBoard\(/)) break;
  if (lines[i].match(/^  traitIds\(/)) {
    betweenTraits.push(lines[i]);
    continue;
  }
  if (/^  [A-Z]/.test(lines[i]) || /^  POS_/.test(lines[i]) || /^  TARGET_TRAITS/.test(lines[i])) {
    betweenTraits.push(lines[i]);
  }
}

const strategyBody = `${fileHeader}class Set19HyperpopRerollStrategy extends StrategyBase implements Strategy {
  id = "hyperpop-reroll";
  name = "Hyperpop Reroll";
${constExpose}
${forwards}

${betweenTraits.join("\n")}

${METHOD_MAP.strategy.filter((n) => n !== "traitIds").map((n) => methods[n]).join("\n\n")}

${methods.traitIds}

}
const set19HyperpopRerollStrategy = new Set19HyperpopRerollStrategy();

${source.slice(source.indexOf('registerStrategy("set19"'))}
`;

fs.writeFileSync(SRC, strategyBody);

fs.writeFileSync(
  path.join(ROOT, "src/sets/19/strats/hyperpop-reroll/constants.ts"),
  "/** Loaded before policies; score tier for Lulu Teemo parking. */\nvar HOLDER_SCORE_TEEMO_PARK = 500;\n"
);

console.log("split complete");