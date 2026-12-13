/* Hyperpop Reroll leveling policy (Phase 3 Step 1b). */
class HyperpopLevelingPolicy {
  saveLine(gold: number, floor: number): string | null {
    const target = Math.min(GOLD_INTEREST, Math.max(0, num(floor, 0)));
    return (!(target > 0) || gold >= target)
      ? null
      : `SAVE to ${  target  } gold.`;
  }

  buyXpLine(st: CoachState, target: number, opts?: BuyXpOpts): string | null {
    opts = opts || {};
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const goal = Math.min(10, Math.max(level, num(target, level + 1)));
    if (level >= goal)
      return null;

    const rem = xpToReach(level, st.xp, goal, !!st.cheapLevels);
    const cost = goldToBuyXp(rem);
    const noRoll = opts.noRoll !== false;
    const noRollBit = noRoll
      ? ", do not roll"
      : "";
    // Slam = break interest / dump gold to finish the level. Otherwise only spend above 50g.
    const slam = !!opts.spendAll || !!st.interestDisabled;
    const spendAllBit = " — spend everything to level";
    const spendKeepBit = ` — only buy XP down to ${GOLD_INTEREST} gold`;

    if (rem <= 0)
      return `LEVEL to ${goal} now${noRollBit}`;

    // Can finish (or must dump): say plainly whether the buy leaves the 50-gold interest floor intact.

    if (gold >= cost || slam) {
      // Slam (bleed / all-in / interest off) ignores the floor; otherwise the note is the only gold tail.
      const spendBit = slam
        ? spendAllBit
        : "";
      const noteBit = st.interestDisabled
        ? ""
        : ` — ${hyperpopLevelingPolicy.floorNote(gold, cost)}`;
      return `LEVEL to ${goal} now (${cost} gold)${noRollBit}${spendBit}${noteBit}`;
    }

    // Not enough to finish: buy XP with excess above interest only.

    if (gold > GOLD_INTEREST) {
      const rollBit = noRoll
        ? ". Do not roll"
        : "";
      return `BUY XP to level ${goal} (${cost} gold)${rollBit}${spendKeepBit}`;
    }

    return hyperpopLevelingPolicy.saveLine(gold, GOLD_INTEREST);
  }

  /**
   * Interest-floor note for a gold spend: does buying `spend` gold (leaving `gold - spend`) stay at 50+?
   * Wording lives in formatGoldFloorNote (src/ui/action-reason.ts). `approx` marks a rolled-down-to-floor estimate.
   */
  floorNote(gold: number, spend: number, approx?: boolean): string {
    const leaves = Math.max(0, gold - spend);
    const kind: GoldFloorKind = gold < GOLD_INTEREST
      ? "already"
      : leaves > GOLD_INTEREST
      ? "above"
      : leaves === GOLD_INTEREST
      ? "at"
      : "below";
    return formatGoldFloorNote(kind, leaves, approx);
  }

  rollUntilLine(unitName: string, floor: number, gold: number, interestOff?: boolean): string | null {

    if (!(gold > floor))
      return hyperpopLevelingPolicy.saveLine(gold, floor);

    const line = (!(floor > 0))
      ? `ROLL for ${  unitName  }. Spend all gold`
      : `ROLL for ${  unitName  } until ${  floor  } gold`;
    // Rolling to a floor of 50+ keeps interest (the line already names the floor); below that, say so.
    return (interestOff || floor >= GOLD_INTEREST)
      ? line
      : `${line} — ${hyperpopLevelingPolicy.floorNote(gold, gold - floor, floor > 0)}`;
  }

  orderLines(st: CoachState, stage: string, level: number, opts: { noXpGate: boolean }): string[] {
    const lines: string[] = [];
    const hasKobuko = (st
      .stars
      .kobuko || 0) > 0;
    const hasSeraphine = (st
      .stars
      .seraphine || 0) > 0;
    const hasLulu = (st
      .stars
      .lulu || 0) > 0;
    const hasTristana = (st
      .stars
      .tristana || 0) > 0;
    const hasTeemo = (st
      .stars
      .teemo || 0) > 0;
    const ziggsStars = st
      .stars
      .ziggs || 0;
    const miss3 = missing3(st.stars, hyperpopRerollConstants.STAR3);
    // Early level gates: no XP before 2-3, level 4 at 2-3.

    if (level < 4 && !stageGe(stage, "2-3") && opts.noXpGate) {
      lines.push("ORDER: Do not buy XP before 2-3 (keep 10+ gold at 2-1)");
    }

    if (level < 4)
      lines.push("ORDER: Level 4 at 2-3 (20+ gold)");

    // Quest unlocks in unlock order.

    if (!hasKobuko) {
      lines.push(
        ziggsStars >= 2 && hyperpopItemsPolicy.ziggsCompletedCount(st) >= 1
          ? "ORDER: Unlock Kobuko — unlocked, buy from shop"
          : "ORDER: Unlock Kobuko — 1 completed item on 2★ Ziggs"
      );
    }

    if (!hasSeraphine && !stageGe(stage, "2-4")) {
      lines.push("ORDER: Unlock Seraphine — 4 rerolls before the 2-4 carousel");
    }

    if (level < 5)
      lines.push("ORDER: Level 5 at 3-2");

    // Stage 3 level-5 econ: interest floor 50, then only spend excess each round.

    if (level >= 5 && !stageGe(stage, "4-1")) {
      lines.push("ORDER: Stage 3 at level 5 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)");
      lines.push("ORDER: Low health — fine to drop below 50 to stabilize, then rebuild to 50");
    }

    if (!hasLulu)
      lines.push("ORDER: Unlock Lulu — 10 Hyperpop casts");

    if (!hasTristana)
      lines.push("ORDER: Unlock Tristana — 5 Hyperpop kills");

    if (!hasTeemo)
      lines.push("ORDER: Unlock Teemo — 900 Hype");

    // Item placement order (moved here from STRATEGY). Unit sub-bullets render under "Items" in the ORDER callout.

    if (!stageGe(stage, "3-2")) {
      lines.push([
        "ORDER: Items",
        "Ziggs — first completed item; Ability Power items first",
        "Seraphine — Ability Power items after Ziggs",
        "Tristana — Attack Damage items",
        "Kobuko — tank items only",
        "Lulu — hold Teemo's items until he arrives"
      ].join("\n- "));
    }

    // Later level gates (PROVISIONAL: Mobalytics Dec 2 — refresh ~Dec 9 with live MetaTFT data).
    // Stage 4+: level deadlines beat unfinished 3★ rolling.

    if (stageGe(stage, "4-1") && level < 8) {
      lines.push("ORDER: Stage 4+ gold — hit level deadlines (6 by 4-1, 7 by 4-5, 8 by 5-2); do not burn gold finishing 3★ units");
    }

    if (level < 6) {
      lines.push(
        miss3
          ? (stageGe(stage, "4-1")
            ? "ORDER: Level 6 by 4-1 — level deadline beats unfinished 3★ units"
            : "ORDER: Level 6 once Ziggs, Kobuko, and Lulu are 3★ — until then stay at 5 and only roll gold above 50")
          : "ORDER: Level 6 — Ziggs, Kobuko, and Lulu are 3★"
      );
    }

    if (level < 7)
      lines.push("ORDER: Level 7 at 4-5");

    if (level < 8)
      lines.push("ORDER: Level 8 at 5-2");

    if (level < 9)
      lines.push("ORDER: Level 9 at 6-2");

    return lines;
  }

  decide(st: CoachState): DecideResult {
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const hp = Math.max(0, num(st.hp, HP_FULL));
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const owned = ownedIds(st.stars);
    const ecl = hyperpopPivotPolicy.eclipsePlan(owned, st
      .comps
      .spatula, st
      .comps
      .tear, stage, false);
    const traits = hyperpopPivotPolicy.traitCounts(owned, hyperpopItemsPolicy.emblemBonus(st));
    const hpCut = allIn
      ? HP_ALLIN_CUT
      : late
        ? HP_LATE_CUT
        : HP_CRITICAL;
    const bleed = hp < hpCut;
    const noInterest = !!st.interestDisabled;
    const lobby = allIn
      ? `${players  } players left. Spend all gold`
      : null;
    const ziggsStars = st
      .stars
      .ziggs || 0;
    const ziggsHasItem = hyperpopItemsPolicy.ziggsCompletedCount(st) >= 1;
    const hasKobuko = (st
      .stars
      .kobuko || 0) > 0;
    const hasLulu = (st
      .stars
      .lulu || 0) > 0;
    const hasTristana = (st
      .stars
      .tristana || 0) > 0;
    const hyperN = traits.filter((t) => t.name === "Hyperpop")[0];
    function hpPressure(): string | null {
      return (!bleed)
        ? null
        : (hp < HP_CRITICAL)
        ? `Under ${  hp  } HP — spend everything to stabilize`
        : `Under ${  hp  } HP — spend to stabilize`;
    }
    function interestSave(amount: number): string | null {
      return (noInterest)
        ? null
        : hyperpopLevelingPolicy.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    }
    // Structured STRATEGY-panel entries: GUIDANCE finalizer turns them into the PLAY / Unlock bullets.
    const play: PlayEntry[] = [];
    const unlocks: UnlockHint[] = [];
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      // ORDER steps are a full checklist: keep them out of the reasons slice below, append after.
      const orderBody = (list || []).filter((line) => /^ORDER:/.test(String(line || "")));
      let body = (list || []).filter((line) => line && !/^ORDER:/.test(String(line)));
      if (lobby)
        body = body.filter((line) => String(line).indexOf("SAVE ") !== 0);

      // Deadline LEVEL with "do not roll" must not also say "spend to stabilize".
      const noRoll = body.some((line) => /do not roll/i.test(String(line || "")));

      if (noRoll || action === "LEVEL") {
        body = body.filter((line) => !/spend to stabilize|spend everything to stabilize/i.test(String(line || "")));
      }

      const hpLine = (!noRoll && action !== "LEVEL")
        ? hpPressure()
        : null;
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      // Opener missed (no Ziggs, no Kobuko) from 3-2: tip the Ionic Spark Jazz Jinx pivot (text only, never auto-switch).
      const hasPivotLine = body.some((line) => /^PIVOT to /.test(String(line)));
      const jazz = hasPivotLine
        ? null
        : hyperpopPivotPolicy.jazzPivotReason(st);
      if (jazz)
        body.splice(Math.min(1, body.length), 0, jazz);

      const r = lobby
        ? [lobby].concat(body)
        : body;
      const out: DecideResult = {
        action: action,
        reasons: r
          .slice(0, lobby || hpLine
          ? 8
          : 7)
          .concat(orderBody as string[]),
        eclipse: ecl,
        traits: traits
      };

      if (play.length)
        out.play = play.slice();

      if (unlocks.length)
        out.unlocks = unlocks.slice();

      return out;
    }
    const reasons: Array<string | null> = [];

    if (ecl === false) {
      const tip = hyperpopPivotPolicy.pivotReason(st, ecl);

      if (tip) {
        reasons.push(tip);
      } else {
        reasons.push("STRATEGY: Hyperpop opener is dead — prefer Ionic Spark Jinx Fast 9 if you crafted tank items, or Classical Jhin if AD / Classical was open");
      }

      reasons.push("STRATEGY: Lock a Fast 9 plan by 4-1; do not sit a dead Hyperpop opener");

      if (level < 7) {
        const to7 = hyperpopLevelingPolicy.buyXpLine(st, Math.min(7, level + 1), { spendAll: allIn || bleed });
        reasons.unshift(to7 || "BUY XP");
        return pack("LEVEL", reasons);
      }

      return pack("PIVOT", reasons);
    }

    // Ordered unlock / level steps belong in the ORDER callout (done steps are omitted);
    // ACTIONS below receives only the current unlock step.
    set19HyperpopRerollStrategy
      .orderLines(st, stage, level, { noXpGate: !allIn && !bleed })
      .forEach((line) => reasons.push(line));

    // Current unlock step only (ACTIONS)

    if (!hasKobuko) {
      if (ziggsStars < 1)
        reasons.push("BUY every Ziggs");

      if (ziggsStars >= 2 && !ziggsHasItem) {
        reasons.push("Slam a finished item on 2★ Ziggs — that unlocks Kobuko");
      } else if (ziggsStars >= 2 && ziggsHasItem) {
        reasons.push("BUY Kobuko from the next shop — unlock complete");
      } else {
        reasons.push("2-star Ziggs + one item unlocks Kobuko");
      }

    } else if (!hasLulu && (ecl === null || !stageGe(stage, "3-2"))) {
      if (ziggsStars < 1)
        reasons.push("Field Kobuko with Ziggs — keep Hyperpop active to unlock Lulu (10 casts; not in the shop before then)");
    } else if (!hasTristana && (ecl === null || !stageGe(stage, "3-2"))) {
      reasons.push("Keep Hyperpop active — get 5 kills to unlock Tristana (not in the shop before then)");
    }

    // Seraphine: time-gated Stage 2 quest (4 rerolls before the 2-4 carousel).

    if (!((st
      .stars
      .seraphine || 0) > 0) && !stageGe(stage, "2-4")) {
      reasons.push("Do 4 rerolls before the Stage 2 carousel to unlock Seraphine (not unlocked yet — not in the shop until then)");
    }

    if (stageGe(stage, "3-2") && !stageGe(stage, "4-1")) {
      reasons.push("STRATEGY: Scout: if two or more boards show Ziggs/Kobuko/Lulu, consider Ionic Spark Jazz Jinx.");
    }

    if (stageGe(stage, "4-1") && ecl === true) {
      reasons.push("STRATEGY: Lock Hyperpop by 4-1 — craft remaining components; hold Teemo comps or strip via Hype removers later");
    }

    if (hyperN && hyperN.n >= 3 && hyperN.n < 5 && stageGe(stage, "4-1")) {
      // PROVISIONAL: Mobalytics Dec 2 — Hyperpop 5 gives Teemo the 3x multiplier; refresh ~Dec 9 with live MetaTFT data
      reasons.push("STRATEGY: Need Hyperpop 5 for Teemo (3x multiplier at 5)");
    }

    // Level 3 at 2-1 (keep 10+ gold, no XP buys); level 4 at 2-3

    if (level < 4) {
      // "Do not buy XP before 2-3" / "Level 4 at 2-3" live in the ORDER callout (orderLines).

      if (stageGe(stage, "2-3") || allIn || bleed) {
        const cost4 = goldToBuyXp(xpToReach(level, st.xp, 4, !!st.cheapLevels));

        if (gold >= cost4 || bleed || allIn) {
          reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 4, { spendAll: allIn || bleed }) || "BUY XP to level 4");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 4) || "BUY XP to level 4");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 5 at 3-2

    if (level < 5) {

      if (stageGe(stage, "3-2") || allIn || bleed) {
        const cost5 = goldToBuyXp(xpToReach(level, st.xp, 5, !!st.cheapLevels));

        if (gold >= cost5 || bleed || allIn) {
          reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 5, { spendAll: allIn || bleed }) || "BUY XP to level 5");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 5) || "BUY XP to level 5");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    const miss = missing3(st.stars, hyperpopRerollConstants.STAR3);
    // Stage 4+ level deadlines beat unfinished 3★ rolling (6 by 4-1, 7 by 4-5, 8 by 5-2, 9 by 6-2).
    const deadlineLevel =
      level < 6 && stageGe(stage, "4-1")
        ? 6
        : level < 7 && stageGe(stage, "4-5")
          ? 7
          : level < 8 && stageGe(stage, "5-2")
            ? 8
            : level < 9 && stageGe(stage, "6-2")
              ? 9
              : 0;
    // Stage 3 at level 5: hit 50g, then only spend excess (until the 4-1 level-6 deadline).

    if (miss && level === 5 && !deadlineLevel) {
      const target = hyperpopPivotPolicy.star3Target(st, miss);
      const who = target.who;
      const rollCut = allIn || noInterest
        ? 0
        : late
          ? GOLD_SAVE_MID
          : GOLD_INTEREST;
      const stay = "STAY at level 5. Hold XP until Ziggs, Kobuko, and Lulu are 3-star";
      if (target.note)
        reasons.push(target.note);

      if (bleed) {
        reasons.unshift(stay);
        reasons.unshift(hyperpopLevelingPolicy.rollUntilLine(who, 0, gold, noInterest) || "ROLL. Spend to stabilize");
        return pack("ROLL", reasons);
      }

      if (gold > rollCut || allIn) {
        reasons.unshift(stay);
        reasons.unshift(hyperpopLevelingPolicy.rollUntilLine(who, rollCut, gold, noInterest));
        return pack("ROLL", reasons);
      }

      reasons.unshift(stay);
      reasons.unshift(noInterest
        ? null
        : hyperpopLevelingPolicy.saveLine(gold, rollCut || GOLD_INTEREST));
      return pack("HOLD", reasons);
    }

    if (miss && deadlineLevel) {
      const costD = goldToBuyXp(xpToReach(level, st.xp, deadlineLevel, !!st.cheapLevels));
      reasons.unshift(`Level ${deadlineLevel} deadline — do not burn gold finishing 3★ units`);

      if (gold >= costD || bleed || allIn) {
        reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, deadlineLevel, { spendAll: allIn || bleed }) || `BUY XP to level ${deadlineLevel}`);
        return pack("LEVEL", reasons);
      }

      reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, deadlineLevel) || `BUY XP to level ${deadlineLevel}`);
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    if (miss && level > 5) {
      // Between deadlines: soft-roll for missing 3★ above 50g (never block the next deadline).
      const target = hyperpopPivotPolicy.star3Target(st, miss);
      const who = target.who;
      const rollCut = allIn || noInterest
        ? 0
        : late
          ? GOLD_SAVE_MID
          : GOLD_INTEREST;
      if (target.note)
        reasons.push(target.note);

      reasons.unshift(`Still finishing ${UNIT[miss].name} 3★ — only spend gold above ${rollCut || GOLD_INTEREST}; level deadlines come first`);

      if (gold > rollCut || bleed || allIn) {
        reasons.unshift(hyperpopLevelingPolicy.rollUntilLine(who, bleed || allIn
          ? 0
          : rollCut, gold, noInterest));
        return pack("ROLL", reasons);
      }

      reasons.unshift(noInterest
        ? null
        : hyperpopLevelingPolicy.saveLine(gold, rollCut || GOLD_INTEREST));
      return pack("HOLD", reasons);
    }

    // Ziggs / Kobuko / Lulu all 3★ — level 6 now (Mobalytics ~3-7; 4-1 is the latest allowed), 7 at 4-5, 8 at 5-2, 9 at 6-2 (PROVISIONAL)

    if (!miss) {
      play.push({ unit: "swain", reason: "Frontman 2 is Kobuko + Swain" });
      play.push({ unit: "garen", reason: "Choreographer 2 is Lulu + Garen (Synthwave)" });
      unlocks.push({ unit: "teemo", how: "with 900 Hype for Hyperpop 5" });

      if (level < 6) {
        const cost6 = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));

        if (gold >= cost6 || bleed || allIn) {
          reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 6, { spendAll: allIn || bleed }) || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 6) || "BUY XP to level 6");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      if (level < 7) {

        if (stageGe(stage, "4-5") || allIn || bleed) {
          const cost7 = goldToBuyXp(xpToReach(level, st.xp, 7, !!st.cheapLevels));

          if (gold >= cost7 || bleed || allIn) {
            reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 7, { spendAll: allIn || bleed }) || "BUY XP to level 7");
            return pack("LEVEL", reasons);
          }

          reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 7) || "BUY XP to level 7");
          return pack(noInterest
            ? "LEVEL"
            : "HOLD", reasons);
        }

        reasons.unshift("Stabilize at 6 until 4-5, then level for Teemo (Hyperpop 5) / Swain (Frontman 2) / Garen (Choreographer 2)");
        reasons.unshift(interestSave(gold));
        return pack("HOLD", reasons);
      }

      if (level < 8) {

        if (stageGe(stage, "5-2") || allIn || bleed) {
          const cost8 = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));

          if (gold >= cost8 || bleed || allIn) {
            reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 8, { spendAll: allIn || bleed }) || "BUY XP to level 8");
            return pack("LEVEL", reasons);
          }

        } else {
          reasons.unshift("Stay at 7 until 5-2, then level to 8");
        }

      } else if (level < 9 && (stageGe(stage, "6-2") || allIn)) {
        // Level 9 deadline is 6-2 — do not push early on bleed; stabilize/roll instead.
        const cost9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

        if (gold >= cost9 || allIn) {
          reasons.unshift(hyperpopLevelingPolicy.buyXpLine(st, 9, { spendAll: allIn }) || "BUY XP to level 9");
          return pack("LEVEL", reasons);
        }

      }

      if ((allIn || bleed) && gold > 0) {
        const spendAllNote = noInterest
          ? ""
          : ` — ${hyperpopLevelingPolicy.floorNote(gold, gold)}`;
        reasons.unshift(allIn
          ? `ROLL. Spend all gold${spendAllNote}`
          : "ROLL. Spend to stabilize");
        return pack("ROLL", reasons);
      }

      reasons.unshift((st
        .stars
        .teemo || 0) > 0
        ? "Play the board — craft Teemo BiS"
        : "Play the board — craft Teemo BiS when he arrives");
      return pack("HOLD", reasons);
    }

    reasons.unshift(interestSave(gold));
    return pack("HOLD", reasons);
  }

}
var hyperpopLevelingPolicy = new HyperpopLevelingPolicy();
