/* Classify legacy SuggestedAction lines → reason codes; format back to display text. */

function findUnitIdByName(name: string, comps?: Array<string | null> | null): string | null {
  const n = String(name || "").trim();
  if (!n)
    return null;

  const matches: string[] = [];
  const seen: Record<string, boolean> = {};
  const consider = function(id: string): void {
    const u = UNIT[id];
    if (!u || u.name !== n || seen[id])
      return;

    seen[id] = true;
    matches.push(id);
  };
  activeUnits().forEach((u) => { consider(u.id); });
  Object
    .keys(UNIT)
    .forEach((id) => { consider(id); });
  if (!matches.length)
    return null;

  const st = typeof coachApp !== "undefined" && coachApp
    ? coachApp.st
    : null;
  const want = (comps || []).filter((c): c is string => !!c);

  if (st && want.length && matches.length > 1) {
    const wearer = matches.filter((id) => {
      const bag: Record<string, number> = {};
      worn(st, id).forEach((e) => {
        if (e.kind === "comp")
          bag[e.id] = (bag[e.id] || 0) + 1;
      });
      return want.every((c) => {
        if ((bag[c] || 0) <= 0)
          return false;

        bag[c] -= 1;
        return true;
      });
    })[0];
    if (wearer)
      return wearer;
  }

  if (st && matches.length > 1) {
    const owned = matches.filter((id) => (st.stars[id] || 0) > 0);
    if (owned.length === 1)
      return owned[0];
  }

  return matches[0];
}

function findItemIdByName(name: string): string | null {
  const n = String(name || "").trim();
  if (!n)
    return null;

  const pool = activeSet()
    ? activeItems()
    : ITEMS;
  for (let i = 0; i < pool.length; i++) {
    if (pool[i].name === n || pool[i].short === n)
      return pool[i].id;
  }
  const keys = Object.keys(ITEM);
  for (let i = 0; i < keys.length; i++) {
    const it = ITEM[keys[i]];
    if (it.name === n || it.short === n)
      return keys[i];
  }
  return null;
}

function findCompIdByLabel(label: string): string | null {
  const n = String(label || "").trim();
  if (!n)
    return null;

  for (let i = 0; i < COMPS.length; i++) {
    const c = COMPS[i];
    if (c.full === n || c.name === n || compFull(c.id) === n)
      return c.id;
  }
  return null;
}

function splitSwapPrefix(text: string): { prefix: string | null; rest: string } {
  const m = /^((?:SWAP|REMOVE)[^.]+\.)\s+([\s\S]*)$/.exec(String(text || ""));
  return m
    ? { prefix: m[1], rest: m[2] }
    : { prefix: null, rest: String(text || "") };
}

/** Optional " — spend everything to level" / " — only buy XP down to N gold" tail (one capture group). */
const LEVEL_SPEND_RE = "(?: — (spend everything to level|only buy XP down to \\d+ gold))?";

/** Where a gold spend leaves the player relative to the interest floor (see formatGoldFloorNote). */
type GoldFloorKind = "above" | "at" | "below" | "already";

const GOLD_FLOOR_PHRASE: Record<GoldFloorKind, string> = {
  above: "stays above",
  at: "stays at",
  below: "drops you below",
  already: "already below"
};

/** Optional " — <phrase> 50 (leaves [~]N gold)" tail (three capture groups: phrase, approx, gold). */
const GOLD_FLOOR_NOTE_RE = "(?: — (stays above|stays at|drops you below|already below) \\d+ \\(leaves (~?)(\\d+) gold\\))?";

/**
 * Interest-floor note appended to gold-spending lines, e.g. "drops you below 50 (leaves 14 gold)".
 * Single text authority: the Hyperpop policy picks the kind, this formats it.
 */
function formatGoldFloorNote(kind: GoldFloorKind, leaves: number, approx?: boolean): string {
  return `${GOLD_FLOOR_PHRASE[kind]} ${GOLD_INTEREST} (leaves ${approx
    ? "~"
    : ""}${leaves} gold)`;
}

function parseLevelSpend(tail: string | undefined): string {
  return (tail)
    ? (/spend everything/i.test(tail)
      ? "all"
      : "interest")
    : "";
}

/** Reads the GOLD_FLOOR_NOTE_RE groups starting at `at`; empty params when the note is absent. */
function parseGoldFloorNote(m: RegExpExecArray, at: number): ActionParams {
  const phrase = m[at];

  if (!phrase)
    return {};

  const kinds = Object.keys(GOLD_FLOOR_PHRASE) as GoldFloorKind[];
  const kind = kinds.filter((k) => GOLD_FLOOR_PHRASE[k] === phrase)[0];
  return { floorNote: kind, leaves: Number(m[at + 2]), approx: m[at + 1] === "~" };
}

function formatGoldFloorBit(p: ActionParams): string {
  return (p.floorNote)
    ? ` — ${formatGoldFloorNote(String(p.floorNote) as GoldFloorKind, Number(p.leaves || 0), !!p.approx)}`
    : "";
}

function inferWhy(why: string | null | undefined): { whyCode?: string; whyParams?: ActionParams } {
  const w = why
    ? String(why).trim()
    : "";
  if (!w)
    return {};

  const bis = /^BiS for (.+)$/.exec(w);

  if (bis) {
    const uid = findUnitIdByName(bis[1]);
    return { whyCode: "bis.unit", whyParams: { unitId: uid || bis[1], unitName: bis[1] } };
  }

  if (w === "Ziggs BiS")
    return { whyCode: "ziggs.bis" };

  if (w === "Kobuko unlock craft")
    return { whyCode: "kobuko.unlock_craft" };

  if (w === "craft ready")
    return { whyCode: "craft.ready" };

  if (w === "Bank item on Ziggs — Kobuko unlock")
    return { whyCode: "kobuko.unlock_bank" };

  if (w === "Slam item on Ziggs — Kobuko unlock")
    return { whyCode: "kobuko.unlock_slam" };

  if (w === "needs a carry with 3 open slots")
    return { whyCode: "tg.needs_carry" };

  const forItem = /^for (.+)$/.exec(w);
  if (forItem)
    return { whyCode: "for.item", whyParams: { itemName: forItem[1] } };

  const code = proseReasonCodeForText(w);
  return (code)
    ? { whyCode: "prose", whyParams: { code: code } }
    : { whyCode: "prose.unknown", whyParams: { code: "" } };
}

function formatWhy(rec: RecommendedAction): string | undefined {
  const code = rec.whyCode;
  if (!code)
    return undefined;

  const p = rec.whyParams || {};

  if (code === "bis.unit") {
    const uid = String(p.unitId || "");
    const name = UNIT[uid]
      ? UNIT[uid].name
      : String(p.unitName || "");
    return `BiS for ${name}`;
  }

  return (code === "ziggs.bis")
    ? "Ziggs BiS"
    : (code === "kobuko.unlock_craft")
    ? "Kobuko unlock craft"
    : (code === "craft.ready")
    ? "craft ready"
    : (code === "kobuko.unlock_bank")
    ? "Bank item on Ziggs — Kobuko unlock"
    : (code === "kobuko.unlock_slam")
    ? "Slam item on Ziggs — Kobuko unlock"
    : (code === "tg.needs_carry")
    ? "needs a carry with 3 open slots"
    : (code === "for.item")
    ? `for ${String(p.itemName || "")}`
    : (code === "prose")
    ? formatProseCopy(String(p.code || ""))
    : undefined;
}

function inferReasonFromSuggested(a: SuggestedAction, kind: RecommendedActionKind): {
  reasonCode: string;
  params: ActionParams;
  whyCode?: string;
  whyParams?: ActionParams;
} {
  const text = String(a.text || "");
  const split = splitSwapPrefix(text);
  const body = split.rest;
  const whyFields = inferWhy(a.why);

  // Shared STRATEGY panel lines: decoded by the one decoder in logic/guidance.ts.
  const guide = guidance.decodeGuidance(text);

  if (guide) {
    return Object.assign({
      reasonCode: "guidance",
      params: { components: guide
        .components
        .join(","), items: guide
        .items
        .join(",") }
    }, whyFields);
  }

  const play = guidance.decodePlay(text);

  if (play) {
    return Object.assign({
      reasonCode: "play.entries",
      params: { entries: play
        .map((e) => `${e.unit}: ${e.reason}`)
        .join("\n") }
    }, whyFields);
  }

  const unlock = guidance.decodeUnlock(text);

  if (unlock) {
    return Object.assign({
      reasonCode: "unlock.hint",
      params: { unit: unlock.unit, how: unlock.how }
    }, whyFields);
  }

  if (kind === "order" || kind === "strategy") {
    const prose = proseReasonCodeForText(text);
    if (prose)
      return Object.assign({ reasonCode: "prose", params: { code: prose } }, whyFields);

    if (/^ORDER:/i.test(text))
      return Object.assign({ reasonCode: "order.unknown", params: {} }, whyFields);

    if (/^STRATEGY:/i.test(text))
      return Object.assign({ reasonCode: "strategy.unknown", params: {} }, whyFields);
  }

  if (/^PIVOT to /i.test(text)) {
    const prose = proseReasonCodeForText(text);
    if (prose)
      return Object.assign({ reasonCode: "prose", params: { code: prose } }, whyFields);

    const pm = /^PIVOT to (.+?): (.+) \(switch STRATEGY to (.+)\)$/.exec(text);

    if (pm) {
      return Object.assign({
        reasonCode: "pivot.strategy",
        params: { target: pm[1], reason: pm[2], strategy: pm[3] }
      }, whyFields);
    }

  }

  const prose = proseReasonCodeForText(text);
  if (prose)
    return Object.assign({ reasonCode: "prose", params: { code: prose } }, whyFields);

  if (a.place && a
    .place
    .comp) {
    return Object.assign({
      reasonCode: "place.comp",
      params: {
        unitId: a
          .place
          .unit,
        compId: a
          .place
          .comp,
        fromUnitId: a
          .place
          .from || null
      }
    }, whyFields);
  }

  if (a.place && a
    .place
    .unit && (a
    .place
    .loot != null || /^PLACE /.test(body))) {
    const pm = /^PLACE (.+) on (.+)$/.exec(body);
    const itemName = pm
      ? pm[1]
      : "";
    const itemId = findItemIdByName(itemName) || itemName;
    return Object.assign({
      reasonCode: "place.item",
      params: { unitId: a
        .place
        .unit, itemId: itemId, loot: a
        .place
        .loot }
    }, whyFields);
  }

  if (a.move && a
    .move
    .kind === "item") {
    const mv = a.move;
    return Object.assign({
      reasonCode: mv.to
        ? "move.item"
        : "move.item_bench",
      params: {
        itemId: mv.item,
        fromUnitId: mv.from,
        toUnitId: mv.to || null,
        swapPrefix: split.prefix
      }
    }, whyFields);
  }

  // "REMOVE <component> [and <component>] from <unit>": informational, precedes a COMBINE that pulls a worn component off that unit.
  const removeComp = /^REMOVE (.+) from (.+)$/.exec(text);
  const removeIds = removeComp
    ? removeComp[1]
      .split(" and ")
      .map((x) => findCompIdByLabel(x))
    : [];
  const removeUnit = removeComp
    ? findUnitIdByName(removeComp[2], removeIds)
    : null;

  if (removeComp && removeUnit && removeIds.length && removeIds.every(Boolean)) {
    return Object.assign({
      reasonCode: "remove.comp",
      params: { compIds: removeIds.join(","), unitId: removeUnit }
    }, whyFields);
  }

  const combine = /^COMBINE (.+) and (.+) to make (.+?)( \(\+1 board slot\))?, place it on (.+)$/.exec(body);

  if (combine || (kind === "combine" && /^COMBINE/.test(body))) {
    const m = combine || /^COMBINE (.+) and (.+) to make (.+?)( \(\+1 board slot\))?, place it on (.+)$/.exec(body);

    if (m) {
      const itemName = m[3];
      const itemId = findItemIdByName(itemName) || itemName;
      const unitId = findUnitIdByName(m[5]) || m[5];
      return Object.assign({
        reasonCode: "combine.item",
        params: {
          itemId: itemId,
          unitId: unitId,
          compA: findCompIdByLabel(m[1]) || m[1],
          compB: findCompIdByLabel(m[2]) || m[2],
          boardSlot: !!m[4],
          swapPrefix: split.prefix
        }
      }, whyFields);
    }

  }

  const holdBench = /^HOLD (.+) on bench$/.exec(body);

  if (holdBench) {
    const compId = findCompIdByLabel(holdBench[1]) || holdBench[1];
    return Object.assign({ reasonCode: "hold.bench", params: { compId: compId } }, whyFields);
  }

  const holdRecipe = /^HOLD (.+) \+ (.+) \u2192 (.+)$/.exec(body);

  if (holdRecipe) {
    return Object.assign({
      reasonCode: "hold.recipe",
      params: {
        compA: findCompIdByLabel(holdRecipe[1]) || holdRecipe[1],
        compB: findCompIdByLabel(holdRecipe[2]) || holdRecipe[2],
        itemId: findItemIdByName(holdRecipe[3]) || holdRecipe[3]
      }
    }, whyFields);
  }

  const putNoSlot = /^PUT (.+) on (.+) — no free slot, swap out the weakest item first$/.exec(body);

  if (putNoSlot) {
    return Object.assign({
      reasonCode: "put.no_slot",
      params: {
        itemId: findItemIdByName(putNoSlot[1]) || putNoSlot[1],
        unitId: findUnitIdByName(putNoSlot[2]) || putNoSlot[2]
      }
    }, whyFields);
  }

  const parkBench = /^PARK (.+) on the bench — no unit on your board can use it yet$/.exec(body);

  if (parkBench) {
    return Object.assign({
      reasonCode: "park.no_user",
      params: { itemId: findItemIdByName(parkBench[1]) || parkBench[1] }
    }, whyFields);
  }

  const parkHolder = /^PARK (.+) on the bench — no board holder yet$/.exec(body);

  if (parkHolder) {
    return Object.assign({
      reasonCode: "park.no_holder",
      params: { itemId: findItemIdByName(parkHolder[1]) || parkHolder[1] }
    }, whyFields);
  }

  const placeUnit = /^PLACE (.+) on the board$/.exec(body);

  if (placeUnit) {
    return Object.assign({
      reasonCode: "place.unit",
      params: { unitId: findUnitIdByName(placeUnit[1]) || placeUnit[1] }
    }, whyFields);
  }

  const placeLine = /^PLACE (.+) on (.+)$/.exec(body);

  if (placeLine) {
    const compId = findCompIdByLabel(placeLine[1]);

    return (compId)
      ? Object.assign({
        reasonCode: "place.comp",
        params: { compId: compId, unitId: findUnitIdByName(placeLine[2]) || placeLine[2] }
      }, whyFields)
      : Object.assign({
      reasonCode: "place.item",
      params: {
        itemId: findItemIdByName(placeLine[1]) || placeLine[1],
        unitId: findUnitIdByName(placeLine[2]) || placeLine[2]
      }
    }, whyFields);
  }

  const moveBench = /^MOVE (.+) off (.+) to the bench$/.exec(body);

  if (moveBench) {
    return Object.assign({
      reasonCode: "move.item_bench",
      params: {
        itemId: findItemIdByName(moveBench[1]) || moveBench[1],
        fromUnitId: findUnitIdByName(moveBench[2]) || moveBench[2],
        swapPrefix: split.prefix
      }
    }, whyFields);
  }

  const moveOn = /^MOVE (.+) off (.+) onto (.+)$/.exec(body);

  if (moveOn) {
    return Object.assign({
      reasonCode: "move.item",
      params: {
        itemId: findItemIdByName(moveOn[1]) || moveOn[1],
        fromUnitId: findUnitIdByName(moveOn[2]) || moveOn[2],
        toUnitId: findUnitIdByName(moveOn[3]) || moveOn[3],
        swapPrefix: split.prefix
      }
    }, whyFields);
  }

  const moveRow = /^MOVE (.+) to row (\d+), column (\d+)$/.exec(body);

  if (moveRow) {
    return Object.assign({
      reasonCode: "move.board",
      params: {
        unitId: findUnitIdByName(moveRow[1]) || moveRow[1],
        row: Number(moveRow[2]),
        col: Number(moveRow[3])
      }
    }, whyFields);
  }

  const bench = /^BENCH (.+)$/.exec(body);

  if (bench) {
    return Object.assign({
      reasonCode: "bench.unit",
      params: { unitId: findUnitIdByName(bench[1]) || bench[1] }
    }, whyFields);
  }

  const save = /^SAVE to (\d+) gold\.$/.exec(body);

  if (save) {
    return Object.assign({ reasonCode: "save.gold", params: { target: Number(save[1]) } }, whyFields);
  }

  const rollSpend = new RegExp(`^ROLL for (.+)\\. Spend all gold${GOLD_FLOOR_NOTE_RE}$`).exec(body);

  if (rollSpend) {
    return Object.assign({
      reasonCode: "roll.spend_all",
      params: Object.assign({ unitName: rollSpend[1] }, parseGoldFloorNote(rollSpend, 2))
    }, whyFields);
  }

  const rollUntil = new RegExp(`^ROLL for (.+) until (\\d+) gold${GOLD_FLOOR_NOTE_RE}$`).exec(body);

  if (rollUntil) {
    return Object.assign({
      reasonCode: "roll.until",
      params: Object.assign({ unitName: rollUntil[1], floor: Number(rollUntil[2]) }, parseGoldFloorNote(rollUntil, 3))
    }, whyFields);
  }

  const rollStop = /^ROLL for (.+)\. Stop below (\d+) gold\.$/.exec(body);

  if (rollStop) {
    return Object.assign({
      reasonCode: "roll.stop_below",
      params: { unitName: rollStop[1], floor: Number(rollStop[2]) }
    }, whyFields);
  }

  const levelFree = new RegExp(`^LEVEL to (\\d+) now(, do not roll)?${LEVEL_SPEND_RE}$`).exec(body);

  if (levelFree) {
    return Object.assign({
      reasonCode: "level.now",
      params: {
        goal: Number(levelFree[1]),
        noRoll: !!levelFree[2],
        spend: parseLevelSpend(levelFree[3])
      }
    }, whyFields);
  }

  const levelCost = new RegExp(`^LEVEL to (\\d+) now \\((\\d+) gold\\)(, do not roll)?${LEVEL_SPEND_RE}${GOLD_FLOOR_NOTE_RE}$`).exec(body);

  if (levelCost) {
    return Object.assign({
      reasonCode: "level.now_cost",
      params: Object.assign({
        goal: Number(levelCost[1]),
        cost: Number(levelCost[2]),
        noRoll: !!levelCost[3],
        spend: parseLevelSpend(levelCost[4])
      }, parseGoldFloorNote(levelCost, 5))
    }, whyFields);
  }

  const buyXp = new RegExp(`^BUY XP to level (\\d+) \\((\\d+) gold\\)(\\. Do not roll)?${LEVEL_SPEND_RE}${GOLD_FLOOR_NOTE_RE}$`).exec(body);

  if (buyXp) {
    return Object.assign({
      reasonCode: "buy_xp",
      params: Object.assign({
        goal: Number(buyXp[1]),
        cost: Number(buyXp[2]),
        noRoll: buyXp[3] != null,
        spend: parseLevelSpend(buyXp[4])
      }, parseGoldFloorNote(buyXp, 5))
    }, whyFields);
  }

  const stay = /^STAY at level (\d+)\. (.+)$/.exec(body);

  if (stay) {
    return Object.assign({
      reasonCode: "stay.level",
      params: { level: Number(stay[1]), note: stay[2] }
    }, whyFields);
  }

  const build = /^BUILD (.+) for (.+)$/.exec(body);

  if (build) {
    return Object.assign({
      reasonCode: "build.bis",
      params: { items: build[1], unitName: build[2] }
    }, whyFields);
  }

  const hpLine = /^Under (\d+) HP — (spend everything to stabilize|spend to stabilize)$/.exec(body);

  if (hpLine) {
    return Object.assign({
      reasonCode: "hp.pressure",
      params: { hp: Number(hpLine[1]), mode: hpLine[2] === "spend everything to stabilize"
        ? "all"
        : "some" }
    }, whyFields);
  }

  const buyEvery = /^BUY every (.+)$/.exec(body);

  // Never drop display copy: unmatched tips keep their legacy text until a template exists.
  return (buyEvery)
    ? Object.assign({
      reasonCode: "buy.every",
      params: { unitName: buyEvery[1] }
    }, whyFields)
    : (text.trim())
      ? Object.assign({
        reasonCode: "raw.text",
        params: { text: text }
      }, whyFields)
      : Object.assign({ reasonCode: "unknown", params: {} }, whyFields);
}

function itemDisplayName(itemId: string): string {
  const it = ITEM[itemId];
  return it
    ? it.name
    : String(itemId || "");
}

function itemShortName(itemId: string): string {
  const it = ITEM[itemId];
  return it
    ? (it.short || it.name)
    : String(itemId || "");
}

function formatLevelSpendBit(spend: unknown): string {
  return (spend === "all")
    ? " — spend everything to level"
    : (spend === "interest")
    ? ` — only buy XP down to ${GOLD_INTEREST} gold`
    : "";
}

function unitDisplayName(unitId: string): string {
  const u = UNIT[unitId];
  return u
    ? u.name
    : String(unitId || "");
}

function formatRecommendedActionText(rec: RecommendedAction): string {
  const code = String(rec.reasonCode || "unknown");
  const p = rec.params || {};

  if (code === "prose")
    return formatProseCopy(String(p.code || ""));

  if (code === "raw.text")
    return String(p.text || "");

  if (code === "buy.every")
    return `BUY every ${String(p.unitName || "")}`;

  if (code === "guidance") {
    return guidance.encodeGuidance({
      components: String(p.components || "")
        .split(",")
        .filter(Boolean),
      items: String(p.items || "")
        .split(",")
        .filter(Boolean),
      componentsCovered: !p.components
    });
  }

  if (code === "play.entries") {
    return guidance.encodePlay(String(p.entries || "")
      .split("\n")
      .map((line) => {
      const at = line.indexOf(": ");
      return { unit: line.slice(0, at), reason: line.slice(at + 2) };
    }));
  }

  if (code === "unlock.hint")
    return guidance.encodeUnlock({ unit: String(p.unit || ""), how: String(p.how || "") });

  if (code === "preferred.comp.completes") {
    return `Completes ${itemShortName(String(p.itemId || ""))} on ${unitDisplayName(String(p.unitId || ""))}`;
  }

  if (code === "preferred.comp.toward") {
    return `Toward ${itemShortName(String(p.itemId || ""))} on ${unitDisplayName(String(p.unitId || ""))}`;
  }

  if (code === "place.comp") {
    return `PLACE ${compFull(String(p.compId || ""))} on ${unitDisplayName(String(p.unitId || ""))}`;
  }

  if (code === "place.unit") {
    return `PLACE ${unitDisplayName(String(p.unitId || ""))} on the board`;
  }

  if (code === "place.item") {
    return `PLACE ${itemDisplayName(String(p.itemId || ""))} on ${unitDisplayName(String(p.unitId || ""))}`;
  }

  if (code === "put.no_slot") {
    return `PUT ${itemDisplayName(String(p.itemId || ""))} on ${unitDisplayName(String(p.unitId || ""))} — no free slot, swap out the weakest item first`;
  }

  if (code === "park.no_user") {
    return `PARK ${itemDisplayName(String(p.itemId || ""))} on the bench — no unit on your board can use it yet`;
  }

  if (code === "park.no_holder") {
    return `PARK ${itemDisplayName(String(p.itemId || ""))} on the bench — no board holder yet`;
  }

  if (code === "combine.item") {
    const id = String(p.itemId || "");
    let item = ITEM[id];

    if (!item) {
      const alt = findItemIdByName(id);
      if (alt)
        item = ITEM[alt];
    }

    if (!item && p.compA && p.compB)
      item = coach
        .craft
        .pairItem(String(p.compA), String(p.compB));

    const unit = unitDisplayName(String(p.unitId || ""));
    const swap = p.swapPrefix
      ? String(p.swapPrefix)
      : null;
    return (item)
      ? coach
        .craft
        .craftLine(item, unit, swap)
      : "";
  }

  if (code === "remove.comp") {
    return coach
      .craft
      .removeCompLine(String(p.compIds || "")
        .split(",")
        .filter(Boolean), unitDisplayName(String(p.unitId || "")));
  }

  if (code === "hold.bench") {
    return `HOLD ${compFull(String(p.compId || ""))} on bench`;
  }

  if (code === "hold.recipe") {
    return coach
      .craft
      .holdRecipeLine(String(p.compA || ""), String(p.compB || ""), String(p.itemId || ""));
  }

  if (code === "move.item_bench") {
    const line = `MOVE ${itemDisplayName(String(p.itemId || ""))} off ${unitDisplayName(String(p.fromUnitId || ""))} to the bench`;
    return p.swapPrefix
      ? `${String(p.swapPrefix)} ${line}`
      : line;
  }

  if (code === "move.item") {
    const line = `MOVE ${itemDisplayName(String(p.itemId || ""))} off ${unitDisplayName(String(p.fromUnitId || ""))} onto ${unitDisplayName(String(p.toUnitId || ""))}`;
    return p.swapPrefix
      ? `${String(p.swapPrefix)} ${line}`
      : line;
  }

  return (code === "move.board")
    ? `MOVE ${unitDisplayName(String(p.unitId || ""))} to row ${p.row}, column ${p.col}`
    : (code === "bench.unit")
    ? `BENCH ${unitDisplayName(String(p.unitId || ""))}`
    : (code === "save.gold")
    ? `SAVE to ${p.target} gold.`
    : (code === "roll.spend_all")
    ? `ROLL for ${String(p.unitName || "")}. Spend all gold${formatGoldFloorBit(p)}`
    : (code === "roll.until")
    ? `ROLL for ${String(p.unitName || "")} until ${p.floor} gold${formatGoldFloorBit(p)}`
    : (code === "roll.stop_below")
    ? `ROLL for ${String(p.unitName || "")}. Stop below ${p.floor} gold.`
    : (code === "level.now")
    ? `LEVEL to ${p.goal} now${p.noRoll
      ? ", do not roll"
      : ""}${formatLevelSpendBit(p.spend)}`
    : (code === "level.now_cost")
    ? `LEVEL to ${p.goal} now (${p.cost} gold)${p.noRoll
      ? ", do not roll"
      : ""}${formatLevelSpendBit(p.spend)}${formatGoldFloorBit(p)}`
    : (code === "buy_xp")
    ? `BUY XP to level ${p.goal} (${p.cost} gold)${p.noRoll
      ? ". Do not roll"
      : ""}${formatLevelSpendBit(p.spend)}${formatGoldFloorBit(p)}`
    : (code === "stay.level")
    ? `STAY at level ${p.level}. ${String(p.note || "")}`
    : (code === "build.bis")
    ? `BUILD ${String(p.items || "")} for ${String(p.unitName || "")}`
    : (code === "pivot.strategy")
    ? `PIVOT to ${String(p.target || "")}: ${String(p.reason || "")} (switch STRATEGY to ${String(p.strategy || "")})`
    : (code === "hp.pressure")
    ? (p.mode === "all")
      ? `Under ${p.hp} HP — spend everything to stabilize`
      : `Under ${p.hp} HP — spend to stabilize`
    : "";
}