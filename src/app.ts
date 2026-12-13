class CoachApp {

    root = document.getElementById("app");

    /** Single source of truth for the board/economy. CoachState is derived read-only via `st`. */
    gs: GameState = gameStateFactory.fromCoachState(defaultState());

    /** Mid-edit blank numeric fields (GameState cannot hold ""). Cleared on commit. */
    statDraft: Partial<Record<StatKey, string>> = {};

    ready = false;

    /**
     * Derived CoachState projection for legacy view/helpers.
     * Getter merges statDraft for mid-edit blanks. Setter replaces GameState (tests / load helpers).
     */
    get st(): CoachState {
      const base = gameStateFactory.toCoachState(coachApp.gs);
      (Object.keys(coachApp.statDraft) as StatKey[]).forEach((k) => {
        const v = coachApp.statDraft[k];
        if (v !== undefined)
          base[k] = v;
      });
      return base;
    }
    set st(v: CoachState) {
      coachApp.statDraft = {};
      // Activate set before sanitize/fromCoachState so roster-scoped stars/gear survive.
      applyActiveFromState(v);
      coachApp.gs = gameStateFactory.fromCoachState(v);
    }

    craftUndo: CraftUndo | null = null;

    pendingActionApply: MoveAction[] = [];

    /** Build rows from the last render — craft buttons' data-i indexes into this. */
    pendingCraftApply: BuildRow[] = [];

    pick: PosCoord | null = null;

    slotPick: number | null = null;

    refTab: string | null = null;

    recipe: string | null = null;

    folded: FoldState = { traits: true, artifacts: true };

    /** User actions since last RESET (session memory; exported via formatGameFile). */
    actionLog: string[] = [];

    historyOpen = false;

    /** LOAD GAME modal (paste game file → replay). */
    loadOpen = false;

    loadError = "";

    /** Draft text kept across failed SAVE re-renders. */
    loadDraft = "";

    moving = false;

    dragOver: PosCoord | null = null;

    dragging: PosCoord | null = null;

    dragRef: DragPointer | null = null;

    slotDrag: SlotDrag | null = null;

    slotDrop = false;

    skipClick = false;

    svgEl: SVGSVGElement | null = null;

    /**
     * Debounce: merge rapid HP edits into one HpChanged (engine advances on net decrease).
     * pendingHp holds the committed-on-timer value; draft shows it immediately.
     */
    hpStageTimer: ReturnType<typeof setTimeout> | null = null;
    pendingHp: number | null = null;

    /** Previous GameState for one-click undo of the last GameEvent. */
    eventUndo: GameState | null = null;

    /**
     * Apply one or more GameEvents as a single undo step (batch).
     */
    dispatchGameEventBatch(events: GameEvent[]): void {
      if (!events.length)
        return;

      const before = coachApp.gs;
      coachApp.eventUndo = before;
      coachApp.statDraft = {};
      let next = before;
      for (let i = 0; i < events.length; i++)
        next = gameEngine.applyEvent(next, events[i]);

      coachApp.gs = next;
      applyActiveFromState(coachApp.st);
      coachApp.persist();
      coachApp.render();
    }

    /** Apply a typed GameEvent via GameEngine (pure). Stores undo snapshot first. */
    dispatchGameEvent(event: GameEvent): void {
      coachApp.dispatchGameEventBatch([event]);
    }

    coachJsonEqual(a: unknown, b: unknown): boolean {
      return JSON.stringify(a) === JSON.stringify(b);
    }

    /** Build typed events for a CoachState transition (bench / gear / roster fields). */
    coachDiffEvents(prev: CoachState, next: CoachState): GameEvent[] {
      const events: GameEvent[] = [];
      if (String(prev.level) !== String(next.level))
        events.push({ type: "LevelChanged", level: num(next.level, 3) });

      if (String(prev.xp) !== String(next.xp))
        events.push({ type: "XpChanged", xp: num(next.xp, 0) });

      if (String(prev.players) !== String(next.players))
        events.push({ type: "PlayersChanged", players: num(next.players, 8) });

      if (String(prev.reforger) !== String(next.reforger))
        events.push({ type: "ReforgerChanged", reforger: num(next.reforger, 0) });

      if (prev.randomize !== next.randomize)
        events.push({ type: "FlagChanged", flag: "randomize", value: !!next.randomize });

      if (prev.interestDisabled !== next.interestDisabled)
        events.push({ type: "FlagChanged", flag: "interestDisabled", value: !!next.interestDisabled });

      if (prev.cheapLevels !== next.cheapLevels)
        events.push({ type: "FlagChanged", flag: "cheapLevels", value: !!next.cheapLevels });

      if (prev.hideOptionalOrderSteps !== next.hideOptionalOrderSteps)
        events.push({
          type: "FlagChanged",
          flag: "hideOptionalOrderSteps",
          value: !!next.hideOptionalOrderSteps
        });

      if (prev.set !== next.set || prev.strategy !== next.strategy) {
        events.push({
          type: "SetChanged",
          setId: next.set,
          strategyId: next.strategy || undefined
        });
      }

      const placedChanged = !coachApp.coachJsonEqual(prev.placed || [], next.placed || []);

      if (placedChanged) {
        events.push({
          type: "PlacedChanged",
          placed: (next.placed || []).map((p) => ({
            id: p.id,
            pos: [p.pos[0], p.pos[1]] as PosCoord,
            stars: p.stars
          }))
        });
      } else
        if (!coachApp.coachJsonEqual(prev.stars, next.stars))
          events.push({ type: "StarsChanged", stars: Object.assign({}, next.stars) });

      if (!coachApp.coachJsonEqual(prev.extras, next.extras))
        events.push({ type: "ExtrasChanged", extras: Object.assign({}, next.extras || emptyExtras()) });

      const gearPrev = sanitizeGear(prev.gear, prev.placed);
      const gearNext = sanitizeGear(next.gear, next.placed);
      const gearChanged = !coachApp.coachJsonEqual(gearPrev, gearNext);
      if (gearChanged)
        events.push({ type: "GearChanged", gear: gearNext });

      const compsChanged = !coachApp.coachJsonEqual(prev.comps, next.comps);
      const lootPrev = sanitizeLoot(prev.loot);
      const lootNext = sanitizeLoot(next.loot);
      const lootChanged = !coachApp.coachJsonEqual(lootPrev, lootNext);
      if (compsChanged && !lootChanged)
        events.push({ type: "CompsChanged", comps: Object.assign({}, next.comps) });
      else if (lootChanged && !compsChanged)
        events.push({ type: "LootChanged", loot: lootNext.map((e) => ({ kind: e.kind, id: e.id })) });
      else if (compsChanged || lootChanged) {
        const bench: { comps?: CompBag; loot?: readonly Equip[] } = {};
        if (compsChanged)
          bench.comps = Object.assign({}, next.comps);

        if (lootChanged)
          bench.loot = lootNext.map((e) => ({ kind: e.kind, id: e.id }));

        events.push({ type: "BenchChanged", ...bench });
      }

      return events;
    }

    /** Apply a CoachState patch via typed events (one undo step). */
    dispatchCoachPatch(next: CoachState | ((prev: CoachState) => CoachState)): void {
      const resolved = typeof next === "function"
        ? next(coachApp.st)
        : next;

      if (resolved === coachApp.st)
        return;

      if (coachApp.hasBlankStat(resolved)) {
        const draft: Partial<Record<StatKey, string>> = {};
        (["gold", "hp", "xp", "reforger"] as StatKey[]).forEach((k) => {
          if (String(resolved[k] ?? "") === "")
            draft[k] = "";
        });
        coachApp.statDraft = draft;
        coachApp.persist();
        coachApp.render();
        return;
      }

      const events = coachApp.coachDiffEvents(coachApp.st, resolved);
      if (!events.length)
        return;

      coachApp.dispatchGameEventBatch(events);
    }

    /**
     * Load / RESET only — emits StateReplaced.
     * In-game edits must use typed GameEvents (batch via dispatchGameEventBatch).
     */
    replaceGameState(next: GameState, opts?: { undo?: boolean }): void {

      if (opts && opts.undo === false) {
        coachApp.statDraft = {};
        coachApp.gs = next;
        applyActiveFromState(coachApp.st);
        coachApp.persist();
        coachApp.render();
        return;
      }

      coachApp.dispatchGameEvent({ type: "StateReplaced", state: next });
    }

    /** Restore state from before the last dispatchGameEvent. */
    undoLastEvent(): void {
      if (!coachApp.eventUndo)
        return;

      coachApp.clearHpStageTimer();
      coachApp.pendingHp = null;
      const prev = coachApp.eventUndo;
      coachApp.eventUndo = null;
      coachApp.statDraft = {};
      coachApp.gs = prev;
      applyActiveFromState(coachApp.st);
      coachApp.persist();
      coachApp.render();
    }

    persist(): void {
      if (!coachApp.ready)
        return;

      try {
        // v2: keep action history with state so new tabs / reloads still export the full game.
        localStorage.setItem(LS_KEY, JSON.stringify({
          v: 2,
          state: coachApp.st,
          actionLog: coachApp.actionLog || []
        }));
      } catch (e) { /* ignore */ }
    }

    logAction(line: string): void {
      const trimmed = String(line || "").trim();
      if (!trimmed || !coachApp.ready)
        return;

      coachApp
        .actionLog
        .push(trimmed);
      coachApp.persist();
    }

    /** Compact coaching fields for @snapshot export (full board reconstructible). */
    snapshotState(st: CoachState): Record<string, unknown> {
      return {
        level: st.level,
        xp: st.xp,
        gold: st.gold,
        hp: st.hp,
        stage: st.stage,
        players: st.players,
        reforger: st.reforger,
        randomize: !!st.randomize,
        interestDisabled: !!st.interestDisabled,
        cheapLevels: !!st.cheapLevels,
        [hideOptionalOrderSnapshotKey()]: !!st.hideOptionalOrderSteps,
        stars: st.stars,
        extras: st.extras,
        comps: st.comps,
        placed: st.placed,
        gear: st.gear,
        loot: st.loot,
        // Only strategies that track first-obtained stages ever have this; omitted otherwise (game files unchanged).
        ...(st.acquired && Object
          .keys(st.acquired)
          .length
          ? { acquired: st.acquired }
          : {})
      };
    }

    /*
     * Game file export format (line-oriented; tests may call coachApp.formatGameFile()):
     *   Line 1: set: <setId>
     *   Line 2: strategy: <strategyId>
     *   Line 3: ---
     *   Session actions since RESET (parseable tokens), then:
     *   @snapshot
     *   { ...current CoachState fields... }
     * Snapshot is authoritative for the current board so export stays useful even if the
     * session log was truncated (e.g. old tab without persisted history).
     */
    formatGameFile(): string {
      const st = coachApp.st;
      const head = [
        `set: ${  st.set || ""}`,
        `strategy: ${  st.strategy || ""}`,
        "---"
      ];
      return head
        .concat(coachApp.actionLog || [])
        .concat(["@snapshot", JSON.stringify(coachApp.snapshotState(st))])
        .join("\n");
    }

    parseGameFile(text: string): {
      set: string;
      strategy: string;
      actions: string[];
      snapshot: Record<string, unknown> | null;
    } {
      const lines = String(text || "").split(/\r?\n/);
      let set = "";
      let strategy = "";
      let i = 0;
      for (; i < lines.length; i++) {
        const raw = lines[i];
        const hash = raw.indexOf("#");
        const t = (hash >= 0
          ? raw.slice(0, hash)
          : raw).trim();
        if (!t)
          continue;

        if (t === "---") {
          i++;
          break;
        }

        const mSet = /^set:\s*(.+)$/i.exec(t);

        if (mSet) {
          set = mSet[1].trim();
          continue;
        }

        const mStrat = /^strategy:\s*(.+)$/i.exec(t);

        if (mStrat) {
          strategy = mStrat[1].trim();
          continue;
        }

        // Tolerate exports that omit a clean header and jump straight to actions.
        break;
      }
      const actions: string[] = [];
      let snapshot: Record<string, unknown> | null = null;
      let snapPending = false;
      for (; i < lines.length; i++) {
        const raw = lines[i];
        const hash = raw.indexOf("#");
        const t = (hash >= 0
          ? raw.slice(0, hash)
          : raw).trim();
        if (!t)
          continue;

        if (t === "@snapshot" || t.toLowerCase() === "snapshot:") {
          snapPending = true;
          continue;
        }

        if (snapPending || t.charAt(0) === "{") {
          const jsonText = snapPending
            ? lines
              .slice(i)
              .join("\n")
              .trim()
            : t;
          snapshot = JSON.parse(jsonText) as Record<string, unknown>;
          break;
        }

        actions.push(t);
      }
      return { set, strategy, actions, snapshot };
    }

    /** Merge a game-file @snapshot object into state (sanitized). */
    applySnapshot(st: CoachState, raw: Record<string, unknown> | null | undefined): CoachState {
      if (!raw || typeof raw !== "object")
        return st;

      const cheapLevels = raw.cheapLevels != null
        ? !!raw.cheapLevels
        : !!st.cheapLevels;
      const level = LEVELS.indexOf(String(raw.level != null
        ? raw.level
        : st.level)) >= 0
        ? String(raw.level != null
          ? raw.level
          : st.level)
        : st.level;
      const stage = STAGES.indexOf(String(raw.stage != null
        ? raw.stage
        : st.stage)) >= 0
        ? String(raw.stage != null
          ? raw.stage
          : st.stage)
        : st.stage;
      const xpRaw = raw.xp != null
        ? raw.xp as string | number
        : st.xp;
      const goldRaw = raw.gold != null
        ? raw.gold as string | number
        : st.gold;
      const hpRaw = raw.hp != null
        ? raw.hp as string | number
        : st.hp;
      const reforgerRaw = raw.reforger != null
        ? raw.reforger as string | number
        : st.reforger;
      const next: CoachState = Object.assign({}, st, {
        level,
        xp: String(clampXp(level, xpRaw, cheapLevels)),
        gold: String(Math.max(0, num(goldRaw, 0))),
        hp: String(Math.max(0, num(hpRaw, HP_FULL))),
        stage,
        players: PLAYERS.indexOf(String(raw.players != null
          ? raw.players
          : st.players)) >= 0
          ? String(raw.players != null
            ? raw.players
            : st.players)
          : st.players,
        reforger: String(Math.max(0, num(reforgerRaw, 0))),
        randomize: raw.randomize != null
          ? !!raw.randomize
          : !!st.randomize,
        interestDisabled: raw.interestDisabled != null
          ? !!raw.interestDisabled
          : !!st.interestDisabled,
        cheapLevels,
        hideOptionalOrderSteps: readHideOptionalOrderFromSnapshot(
          raw as Record<string, unknown>,
          !!st.hideOptionalOrderSteps
        ),
        stars: raw.stars
          ? sanitizeStars(raw.stars)
          : st.stars,
        extras: raw.extras
          ? sanitizeExtras(raw.extras)
          : st.extras,
        comps: raw.comps
          ? Object.assign(emptyComps(), raw.comps as CompBag)
          : st.comps,
        placed: raw.placed
          ? sanitizePlaced(raw.placed)
          : st.placed,
        gear: raw.gear
          ? sanitizeGear(raw.gear, raw.placed || st.placed)
          : st.gear,
        loot: raw.loot
          ? sanitizeLoot(raw.loot)
          : st.loot
      });

      if (raw.placed) {
        next.stars = Object.assign(sanitizeStars(next.stars), starsFromPlaced(next.placed));
        (next.placed || []).forEach((p) => { next.stars[p.id] = p.stars || 1; });
      }

      const acquired = sanitizeAcquired(raw.acquired);
      if (Object
        .keys(acquired)
        .length)
        next.acquired = acquired;

      return next;
    }

    /** Pure state transition for one game-file / action-log line. Unknown verbs are no-ops. */
    applyLogLine(st: CoachState, line: string): CoachState {
      const tokens = String(line || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      if (!tokens.length)
        return st;

      const verb = tokens[0];
      const a = tokens[1];
      const b = tokens[2];

      if (verb === "set-star") {
        const id = a;
        const s = Math.max(0, Math.min(3, Math.floor(Number(b))));
        const stars = Object.assign({}, st.stars);
        stars[id] = s;
        const extras = Object.assign({}, st.extras || emptyExtras());
        extras[id] = 0;
        const next = Object.assign({}, st, { stars, extras });
        return (s === 0)
          ? syncBoard(next, suggestPositions(removeUnit(st.placed || [], id), next))
          : syncBoard(next, autoPlace(st.placed || [], id, s, next));
      }

      if (verb === "set-extras") {
        const id = a;
        const n = Math.floor(Number(b));
        const extras = Object.assign({}, st.extras || emptyExtras());
        const star = st.stars[id] || 0;

        if (star === 0 || star >= 3) {
          extras[id] = 0;
          return Object.assign({}, st, { extras });
        }

        const cur = extras[id] || 0;
        const nextN = n === cur
          ? 0
          : Math.max(0, Math.min(5, n));

        if (star === 1 && nextN === 3) {
          const stars = Object.assign({}, st.stars);
          stars[id] = 2;
          extras[id] = 0;
          const promoted = Object.assign({}, st, { stars, extras });
          return syncBoard(promoted, autoPlace(st.placed || [], id, 2, promoted));
        }

        extras[id] = nextN;
        return Object.assign({}, st, { extras });
      }

      if (verb === "toggle-unit") {
        const id = a;
        const board = st.placed || [];
        const owned = (st.stars[id] || 0) > 0 || board.some((p) => p.id === id);
        const stars = Object.assign({}, st.stars);
        const extras = Object.assign({}, st.extras || emptyExtras());

        if (owned) {
          stars[id] = 0;
          extras[id] = 0;
          const next = Object.assign({}, st, { stars, extras });
          return syncBoard(next, suggestPositions(removeUnit(board, id), next));
        }

        stars[id] = 1;
        const on = Object.assign({}, st, { stars, extras });
        return syncBoard(on, autoPlace(board, id, 1, on));
      }

      if (verb === "move") {
        const from = String(a || "")
          .split(",")
          .map((x) => Number(x)) as PosCoord;
        const to = String(b || "")
          .split(",")
          .map((x) => Number(x)) as PosCoord;
        return (from.length !== 2 || to.length !== 2)
          ? st
          : syncBoard(st, moveOrSwap(st.placed || [], from, to));
      }

      if (verb === "suggest-layout") {
        return syncBoard(st, suggestPositions(st.placed || [], st));
      }

      if (verb === "set-level" || (verb === "set-stat" && a === "level")) {
        const v = verb === "set-level"
          ? a
          : b;
        const prev = num(st.level, 3);
        const lvl = LEVELS.indexOf(String(v)) >= 0
          ? String(v)
          : st.level;
        const nxt = num(lvl, prev);
        const xp = nxt > prev
          ? 0
          : clampXp(nxt, st.xp, !!st.cheapLevels);
        return coachApp.fitBoard(Object.assign({}, st, { level: lvl, xp: String(xp) }));
      }

      if (verb === "add-comp") {
        const comps = Object.assign({}, st.comps);
        comps[a] = Math.max(0, Math.min(10, (comps[a] || 0) + Math.floor(Number(b))));
        return Object.assign({}, st, { comps });
      }

      if (verb === "remove-comp") {
        const comps = Object.assign({}, st.comps);
        comps[a] = Math.max(0, Math.min(10, (comps[a] || 0) - Math.floor(Number(b))));
        return Object.assign({}, st, { comps });
      }

      if (verb === "set-comp") {
        const comps = Object.assign({}, st.comps);
        comps[a] = Math.max(0, Math.min(10, Math.floor(Number(b))));
        return Object.assign({}, st, { comps });
      }

      if (verb === "craft") {
        // craft <itemId> <unitId> [off:<offId>]
        const item = ITEM[a];
        if (!item)
          return st;

        const craftUnit = tokens[1];
        const offTok = tokens[2];
        const offId = offTok && offTok.indexOf("off:") === 0
          ? offTok.slice(4)
          : null;
        const result = craftResult(st, item, craftUnit, offId);
        if (!result)
          return st;

        let benched: BenchFields = { comps: result.comps, loot: sanitizeLoot(st.loot) };
        if (result.lootAdd)
          benched = benchAdd(benched, result.lootAdd);

        return coachApp.fitIfCapChanged(st, Object.assign({}, st, {
          comps: benched.comps,
          gear: result.gear,
          loot: benched.loot
        }));
      }

      if (verb === "to-bench" || verb === "bench-item" || verb === "bench-comp") {
        let spec = a;
        if (verb === "bench-item")
          spec = `item:${a}`;

        if (verb === "bench-comp")
          spec = `comp:${a}`;

        const mItem = /^item:(.+)$/.exec(spec || "");

        if (mItem) {
          const loot = sanitizeLoot(st.loot).concat([{ kind: "item", id: mItem[1] }]);
          return coachApp.fitIfCapChanged(st, Object.assign({}, st, { loot }));
        }

        const mComp = /^comp:(.+)$/.exec(spec || "");

        if (mComp) {
          const comps = Object.assign({}, st.comps);
          comps[mComp[1]] = Math.max(0, Math.min(10, (comps[mComp[1]] || 0) + 1));
          return Object.assign({}, st, { comps });
        }

        return st;
      }

      if (verb === "equip-rec") {
        const itemId = a;
        const unitId = b;
        if (!ITEM[itemId] || !unitId)
          return st;

        const gear = sanitizeGear(st.gear);
        if (!gear[unitId])
          gear[unitId] = [null, null, null];

        const row = gear[unitId];
        // Duplicate BiS (2× Gargoyle) is allowed while the plan still wants another copy.
        if (!wantsBisItem(st, unitId, itemId))
          return st;

        if (holdsTg({ gear }, unitId))
          return st;

        if (itemId === "tg" && row.some(Boolean))
          return st;

        const idx = coachApp.firstEmptySlot(gear, unitId);
        if (idx < 0)
          return st;

        row[idx] = { kind: "item", id: itemId };
        return coachApp.fitIfCapChanged(st, Object.assign({}, st, { gear }));
      }

      if (verb === "equip-rec-comp") {
        const compId = a;
        const unitId = b;
        const eq: Equip = { kind: "comp", id: compId };
        if (!isEquip(eq) || !unitId)
          return st;

        const crafted = craftWornIncomingResult(st, unitId, compId, null);

        if (crafted)
          return coachApp.fitIfCapChanged(st, Object.assign({}, st, { gear: crafted.gear }));

        const gear = sanitizeGear(st.gear);
        if (!gear[unitId])
          gear[unitId] = [null, null, null];

        if (holdsTg({ gear }, unitId))
          return st;

        const idx = coachApp.firstEmptySlot(gear, unitId);
        if (idx < 0)
          return st;

        gear[unitId][idx] = eq;
        return coachApp.fitIfCapChanged(st, Object.assign({}, st, { gear }));
      }

      if (verb === "equip-bench") {
        // equip-bench comp:<id> <unitId> | equip-bench item:<id> <unitId>
        const spec = a || "";
        const unitId = b;
        if (!unitId)
          return st;

        const mComp = /^comp:(.+)$/.exec(spec);

        if (mComp) {
          const cid = mComp[1];
          if (!(st.comps[cid] > 0))
            return st;

          if (holdsTg(st, unitId))
            return st;

          const crafted = craftWornIncomingResult(st, unitId, cid, null);

          if (crafted) {
            const comps = Object.assign({}, st.comps);
            comps[cid] = Math.max(0, (comps[cid] || 0) - 1);
            return coachApp.fitIfCapChanged(st, Object.assign({}, st, { comps, gear: crafted.gear }));
          }

          const placed = placeCompResult(st, cid, unitId);
          return (!placed)
            ? st
            : coachApp.fitIfCapChanged(st, Object.assign({}, st, {
            comps: placed.comps,
            gear: placed.gear
          }));
        }

        const mItem = /^item:(.+)$/.exec(spec);

        if (mItem) {
          const itemId = mItem[1];
          const gear = sanitizeGear(st.gear);
          const loot = sanitizeLoot(st.loot);
          const li = loot.findIndex((e) => e.kind === "item" && e.id === itemId);
          if (li < 0)
            return st;

          if (!gear[unitId])
            return st;

          const idx = coachApp.firstEmptySlot(gear, unitId);
          if (idx < 0)
            return st;

          if (itemId === "tg" && gear[unitId].some(Boolean))
            return st;

          if (holdsTg({ gear }, unitId) && itemId !== "tg")
            return st;

          gear[unitId][idx] = loot[li];
          loot.splice(li, 1);
          return coachApp.fitIfCapChanged(st, Object.assign({}, st, { gear, loot }));
        }

        return st;
      }

      if (verb === "equip-unit") {
        // harness: equip-unit <unitId> item:<id>|comp:<id>|loot:<i>
        const unitId = a;
        const spec = b || "";
        if (!unitId)
          return st;

        const mLoot = /^loot:(\d+)$/.exec(spec);

        if (mLoot) {
          const li = Number(mLoot[1]);
          const loot = sanitizeLoot(st.loot);
          const taken = loot[li];
          if (!taken)
            return st;

          const gear = sanitizeGear(st.gear);
          if (!gear[unitId])
            return st;

          const idx = coachApp.firstEmptySlot(gear, unitId);
          if (idx < 0)
            return st;

          if (taken.kind === "comp") {
            const crafted = craftWornIncomingResult(st, unitId, taken.id, null);

            if (crafted) {
              loot.splice(li, 1);
              return Object.assign({}, st, { gear: crafted.gear, loot });
            }

            if (holdsTg(st, unitId))
              return st;

            gear[unitId][idx] = { kind: "comp", id: taken.id };
            loot.splice(li, 1);
            return Object.assign({}, st, { gear, loot });
          }

          if (taken.id === "tg" && gear[unitId].some(Boolean))
            return st;

          if (holdsTg(st, unitId) && taken.id !== "tg")
            return st;

          gear[unitId][idx] = taken;
          loot.splice(li, 1);
          return Object.assign({}, st, { gear, loot });
        }

        const mItem = /^item:(.+)$/.exec(spec);

        if (mItem) {
          const gear = sanitizeGear(st.gear);
          if (!gear[unitId])
            return st;

          const idx = coachApp.firstEmptySlot(gear, unitId);
          if (idx < 0)
            return st;

          const itemId = mItem[1];
          if (itemId === "tg" && gear[unitId].some(Boolean))
            return st;

          if (holdsTg(st, unitId))
            return st;

          gear[unitId][idx] = { kind: "item", id: itemId };
          return Object.assign({}, st, { gear });
        }

        const mComp = /^comp:(.+)$/.exec(spec);

        if (mComp) {
          const crafted = craftWornIncomingResult(st, unitId, mComp[1], null);
          if (crafted)
            return Object.assign({}, st, { gear: crafted.gear });

          const placed = placeCompResult(st, mComp[1], unitId);
          return (!placed)
            ? st
            : Object.assign({}, st, { comps: placed.comps, gear: placed.gear });
        }

        return st;
      }

      if (verb === "place-loot") {
        return coachApp.applyLogLine(st, `equip-unit ${b} loot:${a}`);
      }

      if (verb === "clear-loot") {
        return Object.assign({}, st, { loot: [] });
      }

      if (verb === "remove-bench") {
        const spec = a || "";
        const mItem = /^item:(.+)$/.exec(spec);

        if (mItem) {
          const loot = sanitizeLoot(st.loot);
          const i = loot.findIndex((e) => e.kind === "item" && e.id === mItem[1]);
          if (i < 0)
            return st;

          loot.splice(i, 1);
          return coachApp.fitIfCapChanged(st, Object.assign({}, st, { loot }));
        }

        const mComp = /^comp:(.+)$/.exec(spec);

        if (mComp) {
          const comps = Object.assign({}, st.comps);
          comps[mComp[1]] = Math.max(0, (comps[mComp[1]] || 0) - 1);
          return Object.assign({}, st, { comps });
        }

        return st;
      }

      if (verb === "stage-s") {
        const r = parseInt(String(st.stage).split("-")[1] || String(ROUND_MIN), PARSE_INT_RADIX);
        return Object.assign({}, st, {
          stage: `${a}-${Number.isFinite(r) && r >= ROUND_MIN && r <= ROUND_MAX
            ? r
            : ROUND_MIN}`
        });
      }

      if (verb === "stage-r") {
        const s = parseInt(String(st.stage).split("-")[0] || String(STAGE_MIN), PARSE_INT_RADIX);
        const stage = Number.isFinite(s)
          ? s
          : STAGE_MIN;
        let r = num(a, ROUND_MIN);
        if (r === ROUND_CAROUSEL)
          r = ROUND_CAROUSEL + 1;
        else if (r === ROUND_SPECIAL) {
          return (stage >= STAGE_MAX)
            ? Object.assign({}, st, { stage: `${STAGE_MAX}-${ROUND_LAST_PLAYABLE}` })
            : Object.assign({}, st, { stage: `${stage + 1}-${ROUND_MIN}` });
        }
        return Object.assign({}, st, { stage: `${stage}-${r}` });
      }

      if (verb === "stage-inc") {
        const order: string[] = gameEngine
          .playableStages()
          .slice();
        let idx = order.indexOf(st.stage);

        if (idx < 0) {
          const parts = String(st.stage)
            .split("-")
            .map((x) => parseInt(x, PARSE_INT_RADIX));
          const ss = Number.isFinite(parts[0])
            ? parts[0]
            : STAGE_MIN;
          const rr = Number.isFinite(parts[1])
            ? parts[1]
            : ROUND_MIN;
          let bump = st.stage;
          if (rr === ROUND_CAROUSEL)
            bump = `${ss}-${ROUND_CAROUSEL + 1}`;
          else if (rr === ROUND_SPECIAL)
            bump = ss >= STAGE_MAX
            ? `${STAGE_MAX}-${ROUND_LAST_PLAYABLE}`
            : `${ss + 1}-${ROUND_MIN}`;

          idx = order.indexOf(bump);
          if (idx < 0)
            idx = 0;

          return Object.assign({}, st, { stage: order[idx] });
        }

        return (idx >= order.length - 1)
          ? st
          : Object.assign({}, st, { stage: order[idx + 1] });
      }

      if (verb === "players") {
        return Object.assign({}, st, {
          players: PLAYERS.indexOf(String(a)) >= 0
            ? String(a)
            : st.players
        });
      }

      if (verb === "set-stat") {
        return coachApp.applyLogLine(st, coachApp.setStatToLogLine(a, b));
      }

      if (["set-gold", "set-hp", "set-xp", "set-reforger"].indexOf(verb) >= 0) {
        const key = verb.slice(4) as StatKey;
        return coachApp.applyStatValue(st, key, Number(a));
      }

      if (["gold", "hp", "xp", "reforger"].indexOf(verb) >= 0) {
        const delta = Number(a);
        return (!Number.isFinite(delta))
          ? st
          : coachApp.applyStatValue(st, verb as StatKey, num(st[verb as StatKey], 0) + delta);
      }

      if (verb === "set-stage" || (verb === "set-stat" && a === "stage")) {
        const v = verb === "set-stage"
          ? a
          : b;
        return Object.assign({}, st, {
          stage: STAGES.indexOf(String(v)) >= 0
            ? String(v)
            : st.stage
        });
      }

      if (["randomize", "interest-disabled", "cheap-levels", "hide-seraphine-step"].indexOf(verb) >= 0) {
        const on = /^(1|on|true|yes)$/i.test(String(a || "on"));
        const key = verb === "interest-disabled"
          ? "interestDisabled"
          : verb === "cheap-levels"
            ? "cheapLevels"
            : verb === "hide-seraphine-step"
              ? "hideOptionalOrderSteps"
              : "randomize";
        const next = Object.assign({}, st, { [key]: on });
        if (key === "cheapLevels")
          next.xp = String(clampXp(next.level, next.xp, on));

        return next;
      }

      if (verb === "toggle-flag") {
        const map: Record<string, string> = {
          randomize: "randomize",
          interestDisabled: "interest-disabled",
          cheapLevels: "cheap-levels",
          hideOptionalOrderSteps: "hide-seraphine-step"
        };
        const mapped = map[a];
        return (!mapped)
          ? st
          : coachApp.applyLogLine(st, `${mapped} ${b || "on"}`);
      }

      if (verb === "set") {
        const resolved = resolveSetAndStrategy(a, st.strategy);
        applyActiveFromState(resolved);
        let next = Object.assign({}, st, { set: resolved.set, strategy: resolved.strategy });
        next = isolateRoster(next);
        next.placed = suggestPositions(next.placed || [], next);
        return next;
      }

      if (verb === "strategy") {
        const resolved = resolveSetAndStrategy(st.set, a);
        applyActiveFromState(resolved);
        return Object.assign({}, st, { strategy: resolved.strategy });
      }

      return st;
    }

    setStatToLogLine(key: string, value: string): string {
      const k = String(key || "").toLowerCase();
      return (k === "level")
        ? `set-level ${value}`
        : (k === "stage")
        ? `set-stage ${value}`
        : (k === "players")
        ? `players ${value}`
        : (["gold", "hp", "xp", "reforger"].indexOf(k) >= 0)
        ? `set-${k} ${value}`
        : `set-${k} ${value}`;
    }

    applyStatValue(st: CoachState, key: StatKey, value: number): CoachState {
      const next = Object.assign({}, st);

      if (key === "xp") {
        const hi = Math.max(0, xpCap(num(st.level, 3), !!st.cheapLevels) - 1);
        next.xp = coachApp.clampStat(value, 0, hi);
        return next;
      }

      if (key === "hp") {
        next.hp = coachApp.clampStat(value, 0, undefined);
        return next;
      }

      next[key] = coachApp.clampStat(value, 0, undefined);
      return next;
    }

    /**
     * Replay a pasted game file: apply set/strategy, process every action line, then
     * land on @snapshot when present (authoritative end state).
     */
    loadGameFile(text: string): { ok: boolean; error?: string } {
      const trimmed = String(text || "").trim();
      if (!trimmed)
        return { ok: false, error: "Paste a game file first" };

      let parsed: {
        set: string;
        strategy: string;
        actions: string[];
        snapshot: Record<string, unknown> | null;
      };
      try {
        parsed = coachApp.parseGameFile(trimmed);
      } catch (e) {
        return { ok: false, error: "Could not parse game file" };
      }

      const noHeader = !parsed.set && !parsed.strategy;
      const noBody = !parsed
        .actions
        .length && !parsed.snapshot;

      if (noHeader && noBody) {
        return { ok: false, error: "Paste a game file first" };
      }

      try {
        const resolved = resolveSetAndStrategy(
          parsed.set || coachApp
            .st
            .set || "",
          parsed.strategy || ""
        );
        applyActiveFromState(resolved);
        let st = defaultState();
        st.set = resolved.set;
        st.strategy = resolved.strategy;
        applyActiveFromState(st);
        st = isolateRoster(st);

        for (let i = 0; i < parsed
          .actions
          .length; i++) {
          st = coachApp.applyLogLine(st, parsed.actions[i]);
        }
        const hadSnapshotBoard = !!(parsed.snapshot && parsed
          .snapshot
          .placed);

        if (parsed.snapshot) {
          st = coachApp.applySnapshot(st, parsed.snapshot);
        }

        st.set = resolved.set;
        st.strategy = resolved.strategy;
        applyActiveFromState(st);
        st = isolateRoster(st);
        // Snapshot board is authoritative; otherwise arrange from owned stars.

        if (!hadSnapshotBoard) {
          st.placed = suggestPositions(st.placed || [], st);
        }

        st = syncBoard(st, st.placed || []);

        coachApp.actionLog = parsed
          .actions
          .slice();
        coachApp.craftUndo = null;
        coachApp.pick = null;
        coachApp.slotPick = null;
        coachApp.refTab = null;
        coachApp.recipe = null;
        coachApp.moving = false;
        coachApp.historyOpen = false;
        coachApp.loadOpen = false;
        coachApp.loadError = "";
        coachApp.loadDraft = "";
        coachApp.clearHpStageTimer();
        coachApp.replaceGameState(gameStateFactory.fromCoachState(st), { undo: false });
        return { ok: true };
      } catch (e) {
        return { ok: false, error: "Could not load game file" };
      }
    }

    /** True when a control is mid-edit with a blank numeric field (skip GameState validation). */
    hasBlankStat(st: CoachState): boolean {
      const keys: StatKey[] = ["gold", "hp", "xp", "reforger"];
      for (let i = 0; i < keys.length; i++) {
        if (String(st[keys[i]] ?? "") === "")
          return true;
      }
      return false;
    }

    setSt(next: CoachState | ((prev: CoachState) => CoachState)): void {
      coachApp.dispatchCoachPatch(next);
    }

    loadState(): void {
      try {
        const raw = localStorage.getItem(LS_KEY);

        if (raw) {
          const envelope = JSON.parse(raw);
          // v2 envelope { v, state, actionLog } or legacy flat CoachState.
          const isV2 = !!(envelope && envelope.v === 2 && envelope.state && typeof envelope.state === "object");
          const parsed = isV2
            ? envelope.state
            : envelope;

          if (isV2 && Array.isArray(envelope.actionLog)) {
            coachApp.actionLog = envelope
              .actionLog
              .map((x: unknown) => String(x || "").trim())
              .filter(Boolean);
          } else {
            coachApp.actionLog = [];
          }

          const migrated = resolveSetAndStrategy(
            String(parsed.set || ""),
            String(parsed.strategy || "")
          );
          applyActiveFromState(migrated);
          const level = LEVELS.indexOf(String(parsed.level || "")) >= 0
            ? String(parsed.level)
            : "3";
          const stage = STAGES.indexOf(String(parsed.stage || "")) >= 0
            ? String(parsed.stage)
            : "2-1";
          const cheapLevels = !!parsed.cheapLevels;
          const base: CoachState = {
            level: level,
            xp: String(clampXp(level, parsed.xp, cheapLevels)),
            gold: String(Math.max(0, num(parsed.gold, 0))),
            hp: String(Math.max(0, num(parsed.hp, HP_FULL))),
            stage: stage,
            players: PLAYERS.indexOf(String(parsed.players || "")) >= 0
              ? String(parsed.players)
              : "8",
            reforger: String(Math.max(0, num(parsed.reforger, 0))),
            randomize: !!parsed.randomize,
            interestDisabled: !!parsed.interestDisabled,
            cheapLevels: cheapLevels,
            hideOptionalOrderSteps: readHideOptionalOrderFromSnapshot(
              parsed as Record<string, unknown>,
              false
            ),
            set: migrated.set,
            strategy: migrated.strategy,
            stars: sanitizeStars(parsed.stars),
            extras: sanitizeExtras(parsed.extras),
            comps: Object.assign(emptyComps(), parsed.comps || {}),
            placed: Array.isArray(parsed.placed)
              ? sanitizePlaced(parsed.placed)
              : [],
            gear: sanitizeGear(parsed.gear, parsed.placed),
            loot: sanitizeLoot(parsed.loot)
          };

          if (!Array.isArray(parsed.placed)) {
            const ecl = eclipsePlan(ownedIds(base.stars), base
              .comps
              .spatula, base
              .comps
              .tear, base.stage, hasLunarEmblem(base));
            base.placed = migratePlaced(base.stars, ecl, base);
          } else {
            base.stars = Object.assign(sanitizeStars(parsed.stars), starsFromPlaced(base.placed));
            // Prefer placed star counts when both disagree.
            (base.placed || []).forEach((p) => { base.stars[p.id] = p.stars || 1; });
          }

          // Optional first-obtained map; absent in older saves → no new-unit board lines.
          const acquired = sanitizeAcquired(parsed.acquired);
          if (Object
            .keys(acquired)
            .length)
            base.acquired = acquired;

          base.placed = suggestPositions(base.placed, base);
          coachApp.gs = gameStateFactory.fromCoachState(isolateRoster(base));
        }

      } catch (e) { /* ignore */ }
      const resolved = resolveSetAndStrategy(coachApp
        .st
        .set, coachApp
        .st
        .strategy);
      applyActiveFromState(resolved);
      const isolated = isolateRoster(Object.assign({}, coachApp.st, {
        set: resolved.set,
        strategy: resolved.strategy
      }));
      coachApp.gs = gameStateFactory.fromCoachState(isolated);
      coachApp.statDraft = {};
      coachApp.ready = true;
    }

    setStar(id: string, s: number): void {
      coachApp.logAction(`set-star ${  id  } ${  s}`);
      const prev = coachApp.st;
      const stars = Object.assign({}, prev.stars);
      stars[id] = s;
      const extras = Object.assign({}, prev.extras || emptyExtras());
      // Extras are bench fodder toward the next star — clear on any star-level change
      // (including unowned / 3★, where extras stay 0).
      extras[id] = 0;
      const next = Object.assign({}, prev, { stars: stars, extras: extras });
      const board = prev.placed || [];
      const resolved = (s === 0)
        ? syncBoard(next, suggestPositions(removeUnit(board, id), next))
        : syncBoard(next, autoPlace(board, id, s, next));
      coachApp.dispatchGameEventBatch([{
        type: "UnitStarSet",
        unitId: id,
        stars: s,
        extras: Object.assign({}, resolved.extras || emptyExtras()),
        placed: (resolved.placed || []).map((p) => ({
          id: p.id,
          pos: [p.pos[0], p.pos[1]] as PosCoord,
          stars: p.stars
        }))
      }]);
    }

    /** Set bench extras (1–5) for a unit; clicking the current value clears to 0. */
    setExtras(id: string, n: number): void {
      let logLine = "";
      const prev = coachApp.st;
      const extras = Object.assign({}, prev.extras || emptyExtras());
      const star = prev.stars[id] || 0;

      if (star === 0 || star >= 3) {
        extras[id] = 0;
        coachApp.dispatchGameEvent({ type: "ExtrasChanged", extras: extras });
        return;
      }

      const cur = extras[id] || 0;
      const nextExtra = n === cur
        ? 0
        : Math.max(0, Math.min(5, Math.floor(n)));

      if (star === 1 && nextExtra === 3) {
        const stars = Object.assign({}, prev.stars);
        stars[id] = 2;
        extras[id] = 0;
        logLine = `set-extras ${  id  } 3`;
        const promoted = Object.assign({}, prev, { stars: stars, extras: extras });
        const resolved = syncBoard(promoted, autoPlace(prev.placed || [], id, 2, promoted));
        coachApp.dispatchGameEventBatch([{
          type: "UnitStarSet",
          unitId: id,
          stars: 2,
          extras: Object.assign({}, resolved.extras || emptyExtras()),
          placed: (resolved.placed || []).map((p) => ({
            id: p.id,
            pos: [p.pos[0], p.pos[1]] as PosCoord,
            stars: p.stars
          }))
        }]);
      } else {
        extras[id] = nextExtra;
        const was = (prev.extras && prev.extras[id]) || 0;
        if (nextExtra !== was)
          logLine = `set-extras ${  id  } ${  nextExtra}`;

        coachApp.dispatchGameEvent({ type: "ExtrasChanged", extras: extras });
      }

      if (logLine)
        coachApp.logAction(logLine);
    }

    toggleUnit(id: string): void {
      coachApp.logAction(`toggle-unit ${  id}`);
      const prev = coachApp.st;
      const board = prev.placed || [];
      const owned = (prev.stars[id] || 0) > 0 || board.some((p) => p.id === id);
      const stars = Object.assign({}, prev.stars);
      const extras = Object.assign({}, prev.extras || emptyExtras());

      if (owned) {
        stars[id] = 0;
        extras[id] = 0;
        const next = Object.assign({}, prev, { stars: stars, extras: extras });
        const resolved = syncBoard(next, suggestPositions(removeUnit(board, id), next));
        coachApp.dispatchGameEventBatch([{
          type: "UnitStarSet",
          unitId: id,
          stars: 0,
          extras: Object.assign({}, resolved.extras || emptyExtras()),
          placed: (resolved.placed || []).map((p) => ({
            id: p.id,
            pos: [p.pos[0], p.pos[1]] as PosCoord,
            stars: p.stars
          }))
        }]);
        return;
      }

      stars[id] = 1;
      const on = Object.assign({}, prev, { stars: stars, extras: extras });
      const resolved = syncBoard(on, autoPlace(board, id, 1, on));
      coachApp.dispatchGameEventBatch([{
        type: "UnitStarSet",
        unitId: id,
        stars: 1,
        extras: Object.assign({}, resolved.extras || emptyExtras()),
        placed: (resolved.placed || []).map((p) => ({
          id: p.id,
          pos: [p.pos[0], p.pos[1]] as PosCoord,
          stars: p.stars
        }))
      }]);
    }

    putOnHex(id: string, stars: number): void {
      if (!coachApp.pick)
        return;

      const dest = coachApp.pick;
      coachApp.dispatchGameEvent({
        type: "UnitPlaced",
        unitId: id,
        pos: dest,
        stars: stars
      });
      coachApp.pick = null;
      coachApp.slotPick = null;
      coachApp.moving = false;
      coachApp.render();
    }

    removeOnHex(): void {
      if (!coachApp.pick)
        return;

      const placed = coachApp
        .st
        .placed || [];
      const occ = placed.find((p) => p.pos[0] === coachApp.pick[0] && p.pos[1] === coachApp.pick[1]);
      if (occ)
        coachApp.dispatchGameEvent({ type: "UnitRemoved", unitId: occ.id });

      coachApp.pick = null;
      coachApp.slotPick = null;
      coachApp.moving = false;
      coachApp.render();
    }

    applyMove(from: PosCoord, to: PosCoord): void {
      coachApp.logAction(`move ${  from.join(",")  } ${  to.join(",")}`);
      coachApp.dispatchGameEvent({ type: "UnitMoved", from: from, to: to });
      coachApp.pick = null;
      coachApp.slotPick = null;
      coachApp.moving = false;
      coachApp.dragOver = null;
      coachApp.dragging = null;
      coachApp.render();
    }

    suggestLayout(): void {
      const prev = coachApp.st;
      const resolved = syncBoard(prev, suggestPositions(prev.placed || [], prev));
      coachApp.dispatchGameEvent({
        type: "PlacedChanged",
        placed: (resolved.placed || []).map((p) => ({
          id: p.id,
          pos: [p.pos[0], p.pos[1]] as PosCoord,
          stars: p.stars
        }))
      });
      coachApp.pick = null;
      coachApp.slotPick = null;
      coachApp.moving = false;
      coachApp.render();
    }

    /** On level / board-cap rise: fill empty slots and arrange to the same ideals as UPDATE. */
    fitBoard(st: CoachState): CoachState {
      return syncBoard(st, fillEmptyFromSuggest(st.placed || [], st));
    }

    fitIfCapChanged(prev: CoachState, next: CoachState): CoachState {
      return (boardCap(prev) === boardCap(next))
        ? next
        : coachApp.fitBoard(next);
    }

    /** Level segment / INCREMENT — raises cap then auto-fills owned ideals into empty slots. */
    setLevel(v: string): void {
      coachApp.logAction(`set-level ${  v}`);
      const p = coachApp.st;
      const prevLevel = num(p.level, 3);
      const nextLevel = num(v, prevLevel);
      const xp = nextLevel > prevLevel
        ? 0
        : clampXp(nextLevel, p.xp, !!p.cheapLevels);
      const resolved = coachApp.fitBoard(Object.assign({}, p, { level: String(v), xp: String(xp) }));
      const events: GameEvent[] = [
        { type: "LevelChanged", level: nextLevel },
        { type: "XpChanged", xp: num(resolved.xp, 0) }
      ];

      if (!coachApp.coachJsonEqual(p.placed || [], resolved.placed || [])) {
        events.push({
          type: "PlacedChanged",
          placed: (resolved.placed || []).map((pu) => ({
            id: pu.id,
            pos: [pu.pos[0], pu.pos[1]] as PosCoord,
            stars: pu.stars
          }))
        });
      }

      coachApp.dispatchGameEventBatch(events);
    }

    addComp(id: string, d: number): void {
      let changed = false;
      coachApp.setSt((prev) => {
        const comps = Object.assign({}, prev.comps);
        const before = comps[id] || 0;
        const next = Math.max(0, Math.min(10, before + d));
        if (next === before)
          return prev;

        comps[id] = next;
        changed = true;
        return Object.assign({}, prev, { comps: comps });
      });
      if (changed && d > 0)
        coachApp.logAction(`add-comp ${  id  } ${  d}`);
      else if (changed && d < 0)
        coachApp.logAction(`remove-comp ${  id  } ${  -d}`);
    }

    craftItem(item: ItemDef, unitId: string, offId: string | null | undefined): void {
      const next = craftResult(coachApp.st, item, unitId, offId);
      if (!next)
        return;

      coachApp.logAction(`craft ${  item.id  } ${  unitId  }${offId
        ? ` off:${  offId}`
        : ""}`);
      coachApp.craftUndo = { comps: Object.assign({}, coachApp
        .st
        .comps), gear: sanitizeGear(coachApp
        .st
        .gear), loot: sanitizeLoot(coachApp
        .st
        .loot) };
      coachApp.setSt((prev) => {
        let benched: BenchFields = { comps: next.comps, loot: sanitizeLoot(prev.loot) };
        if (next.lootAdd)
          benched = benchAdd(benched, next.lootAdd);

        return coachApp.fitIfCapChanged(prev, Object.assign({}, prev, { comps: benched.comps, gear: next.gear, loot: benched.loot }));
      });
    }

    placeLootOnUnit(index: number | string, unitId: string): void {
      const gear = sanitizeGear(coachApp
        .st
        .gear);
      const loot = sanitizeLoot(coachApp
        .st
        .loot);
      const li = Number(index);
      const taken = loot[li];
      if (!taken || !UNIT[unitId] || !gear[unitId])
        return;

      if (taken.kind === "comp") {
        const craftedLoot = craftWornIncomingResult(coachApp.st, unitId, taken.id, null);

        if (craftedLoot) {
          coachApp.craftUndo = { comps: Object.assign({}, coachApp
            .st
            .comps), gear: sanitizeGear(coachApp
            .st
            .gear), loot: sanitizeLoot(coachApp
            .st
            .loot) };
          loot.splice(li, 1);
          coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: craftedLoot.gear, loot: loot })));
          return;
        }

        const cIdx = gear[unitId].indexOf(null);
        if (cIdx < 0 || holdsTg({ gear: gear }, unitId))
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear), loot: sanitizeLoot(coachApp
          .st
          .loot) };
        gear[unitId][cIdx] = { kind: "comp", id: taken.id };
        loot.splice(li, 1);
        coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gear, loot: loot })));
        return;
      }

      if (taken.kind !== "item")
        return;

      const idx = gear[unitId].indexOf(null);
      if (idx < 0)
        return;

      const takenItem = ITEM[taken.id];
      const alreadyEmblem = gear[unitId].some((e, i) => e && i !== idx && e.kind === "item" && e.id === taken.id);
      if (takenItem && takenItem.emblem && alreadyEmblem)
        return;

      if (taken.id === "tg" && gear[unitId].some(Boolean))
        return;

      if (holdsTg({ gear: gear }, unitId))
        return;

      coachApp.craftUndo = { comps: Object.assign({}, coachApp
        .st
        .comps), gear: sanitizeGear(coachApp
        .st
        .gear), loot: sanitizeLoot(coachApp
        .st
        .loot) };
      gear[unitId][idx] = taken;
      loot.splice(li, 1);
      coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gear, loot: loot })));
    }

    findWornSlot(gear: GearTable, unitId: string, kind: EquipKind, id: string): number {
      const row = gear[unitId];
      if (!row)
        return -1;

      for (let i = 0; i < 3; i++) {
        if (row[i] && row[i].kind === kind && row[i].id === id)
          return i;

      }
      return -1;
    }

    canAcceptItem(gear: GearTable, unitId: string, eq: Equip | null | undefined): boolean {
      if (!eq || !gear[unitId] || !(coachApp.st.stars[unitId] > 0))
        return false;

      if (eq.kind !== "item")
        return false;

      if (eq.id === "tg")
        return !gear[unitId].some(Boolean);

      if (holdsTg({ gear: gear }, unitId))
        return false;

      const eqItem = ITEM[eq.id];
      const alreadyEmblem = gear[unitId].some((e) => e && e.kind === "item" && e.id === eq.id);
      return (eqItem && eqItem.emblem && alreadyEmblem)
        ? false
        : coachApp.firstEmptySlot(gear, unitId) >= 0;
    }

    /** Transfer one worn item/comp; mutates gear/loot. Returns true if something moved. */
    transferWornOnce(gear: GearTable, loot: Equip[], fromId: string, toId: string | null, kind: EquipKind, id: string): boolean {
      const si = coachApp.findWornSlot(gear, fromId, kind, id);
      if (si < 0)
        return false;

      const eq = gear[fromId][si];

      if (toId == null) {
        gear[fromId][si] = null;
        loot.push(eq);
        return true;
      }

      if (!coachApp.canAcceptItem(gear, toId, eq))
        return false;

      const di = coachApp.firstEmptySlot(gear, toId);
      if (di < 0)
        return false;

      gear[toId][di] = eq;
      gear[fromId][si] = null;
      return true;
    }

    applyMoveAction(move: MoveAction | null | undefined): void {
      if (!move)
        return;

      if (move.kind === "steps") {
        const steps = move.steps || [];
        if (!steps.length)
          return;

        const gearS = sanitizeGear(coachApp
          .st
          .gear);
        const lootS = sanitizeLoot(coachApp
          .st
          .loot);
        let changedS = false;
        for (let s = 0; s < steps.length; s++) {
          const step = steps[s];
          if (!step || step.kind !== "item")
            continue;

          if (coachApp.transferWornOnce(gearS, lootS, step.from, step.to, "item", step.item))
            changedS = true;
        }
        if (!changedS)
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear), loot: sanitizeLoot(coachApp
          .st
          .loot) };
        coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gearS, loot: lootS })));
        return;
      }

      if (move.kind === "item") {
        const gearI = sanitizeGear(coachApp
          .st
          .gear);
        const lootI = sanitizeLoot(coachApp
          .st
          .loot);
        if (!coachApp.transferWornOnce(gearI, lootI, move.from, move.to, "item", move.item))
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear), loot: sanitizeLoot(coachApp
          .st
          .loot) };
        coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gearI, loot: lootI })));
        return;
      }

      if (move.kind === "tank") {
        const gearT = sanitizeGear(coachApp
          .st
          .gear);
        const lootT = sanitizeLoot(coachApp
          .st
          .loot);
        const fromT = move.from;
        const toT = move.to;
        const missingGear = !gearT[fromT] || !gearT[toT];
        const missingStars = !(coachApp.st.stars[fromT] > 0) || !(coachApp.st.stars[toT] > 0);
        if (missingGear || missingStars)
          return;

        if (holdsTg({ gear: gearT }, toT))
          return;

        let changedT = false;
        for (let ti = 0; ti < 3; ti++) {
          const teq = gearT[fromT][ti];
          if (!teq || teq.kind !== "item")
            continue;

          if (!ITEM[teq.id] || ITEM[teq.id].role !== "TANK")
            continue;

          if (teq.id === "tg")
            continue;

          if (!coachApp.canAcceptItem(gearT, toT, teq))
            break;

          const tEmpty = coachApp.firstEmptySlot(gearT, toT);
          if (tEmpty < 0)
            break;

          gearT[toT][tEmpty] = teq;
          gearT[fromT][ti] = null;
          changedT = true;
        }
        if (!changedT)
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear), loot: sanitizeLoot(coachApp
          .st
          .loot) };
        coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gearT, loot: lootT })));
        return;
      }

      if (move.kind === "extras") {
        const gearE = sanitizeGear(coachApp
          .st
          .gear);
        const lootE = sanitizeLoot(coachApp
          .st
          .loot);
        const need = Math.max(1, Number(move.count) || 1);
        let movedE = 0;
        while (movedE < need) {
          if (!coachApp.transferWornOnce(gearE, lootE, move.from, move.to, "item", move.item))
            break;

          movedE += 1;
        }
        if (!movedE)
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear), loot: sanitizeLoot(coachApp
          .st
          .loot) };
        coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gearE, loot: lootE })));
        return;
      }

      if (move.kind === "reforge") {
        if (!(num(coachApp
          .st
          .reforger, 0) > 0) || !move.eq || !move.from)
          return;

        const gearR = sanitizeGear(coachApp
          .st
          .gear);
        const lootR = sanitizeLoot(coachApp
          .st
          .loot);
        // Same as MOVE-to-bench: strip worn gear onto loot, then spend one reforger.
        if (!coachApp.transferWornOnce(gearR, lootR, move.from, null, move
          .eq
          .kind, move
          .eq
          .id))
          return;

        coachApp.craftUndo = {
          comps: Object.assign({}, coachApp
            .st
            .comps),
          gear: sanitizeGear(coachApp
            .st
            .gear),
          loot: sanitizeLoot(coachApp
            .st
            .loot),
          reforger: String(coachApp
            .st
            .reforger)
        };
        coachApp.setSt((p) => coachApp.fitIfCapChanged(p, Object.assign({}, p, {
            gear: gearR,
            loot: lootR,
            reforger: coachApp.clampStat(num(p.reforger, 0) - 1, 0)
          })));
      }

    }

    placeCompOnUnit(compId: string, unitId: string, fromUnit?: string | null): void {

      if (fromUnit) {
        let gear = sanitizeGear(coachApp
          .st
          .gear);
        const src = gear[fromUnit];
        const dest = gear[unitId];
        if (!src || !dest)
          return;

        let si = -1;
        for (let i = 0; i < 3; i++) {

          if (src[i] && src[i].kind === "comp" && src[i].id === compId) { si = i; break; }

        }
        if (si < 0)
          return;

        const sameUnit = fromUnit === unitId;
        const crafted = craftWornIncomingResult(coachApp.st, unitId, compId, sameUnit
          ? si
          : null);

        if (crafted) {
          coachApp.craftUndo = { comps: Object.assign({}, coachApp
            .st
            .comps), gear: sanitizeGear(coachApp
            .st
            .gear) };
          gear = crafted.gear;
          if (gear[fromUnit] && gear[fromUnit][si])
            gear[fromUnit][si] = null;

          coachApp.setGear(gear);
          return;
        }

        const empty = dest.indexOf(null);
        if (empty < 0)
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear) };
        dest[empty] = src[si];
        src[si] = null;
        coachApp.setGear(gear);
        return;
      }

      const craftedBench = craftWornIncomingResult(coachApp.st, unitId, compId, null);

      if (craftedBench) {
        if (!((coachApp.st.comps[compId] || 0) > 0))
          return;

        coachApp.craftUndo = { comps: Object.assign({}, coachApp
          .st
          .comps), gear: sanitizeGear(coachApp
          .st
          .gear) };
        coachApp.setSt((prev) => {
          const comps = Object.assign({}, prev.comps);
          comps[compId] = Math.max(0, (comps[compId] || 0) - 1);
          return coachApp.fitIfCapChanged(prev, Object.assign({}, prev, { comps: comps, gear: craftedBench.gear }));
        });
        return;
      }

      const next = placeCompResult(coachApp.st, compId, unitId);
      if (!next)
        return;

      coachApp.craftUndo = { comps: Object.assign({}, coachApp
        .st
        .comps), gear: sanitizeGear(coachApp
        .st
        .gear) };
      coachApp.setSt((prev) => coachApp.fitIfCapChanged(prev, Object.assign({}, prev, { comps: next.comps, gear: next.gear })));
    }

    undoCraft(): void {
      if (!coachApp.craftUndo)
        return;

      const snap = coachApp.craftUndo;
      coachApp.setSt((prev) => {
        const patch: { comps: CompBag; gear: GearTable; loot?: Equip[]; reforger?: string } = {
          comps: Object.assign({}, snap.comps),
          gear: sanitizeGear(snap.gear)
        };
        if (snap.loot)
          patch.loot = sanitizeLoot(snap.loot);

        if (snap.reforger != null)
          patch.reforger = String(snap.reforger);

        return coachApp.fitIfCapChanged(prev, Object.assign({}, prev, patch));
      });
      coachApp.craftUndo = null;
      coachApp.render();
    }

    setGear(gear: GearTable): void {
      coachApp.setSt((prev) => coachApp.fitIfCapChanged(prev, Object.assign({}, prev, { gear: gear })));
    }

    firstEmptySlot(gear: GearTable, unitId: string): number {
      const slots = gear[unitId];
      if (!slots)
        return -1;

      for (let i = 0; i < 3; i++) {

        if (!slots[i])
          return i;

      }
      return -1;
    }

    applyEquip(raw: string, zone: { getAttribute(name: string): string | null }): void {
      const parts = String(raw || "").split(":");
      let gear = sanitizeGear(coachApp
        .st
        .gear);
      const loot = sanitizeLoot(coachApp
        .st
        .loot);
      const dropKind = zone.getAttribute("data-drop");

      if (dropKind === "bench") {

        if (parts[0] === "comp" || parts[0] === "item") {
          // One drop zone: the piece is filed by what it IS (benchEquipOf), not by the payload's kind label or
          // by which half of the bench it landed on. Components go to the comps bag, everything else to the loot strip.
          const addEq = benchEquipOf(parts[1]);
          if (!addEq)
            return;

          if (benchSectionOf(addEq) === "comps") {
            coachApp.addComp(addEq.id, 1);
            return;
          }

          coachApp.setSt((p) => {
            const benched = benchAdd(p, addEq);
            return coachApp.fitIfCapChanged(p, Object.assign({}, p, { comps: benched.comps, loot: benched.loot }));
          });
          coachApp.logAction(`to-bench item:${  addEq.id}`);
          return;
        }

        if (parts[0] === "slot") {
          const bu = parts[1];
          const bi = Number(parts[2]);
          if (!gear[bu] || !gear[bu][bi])
            return;

          const moved = gear[bu][bi];
          coachApp.setSt((p) => {
            const gearN = sanitizeGear(p.gear);
            if (!gearN[bu] || !gearN[bu][bi])
              return p;

            // A worn component returns to the comps bag, a worn item to the loot strip.
            const benched = benchAdd(p, gearN[bu][bi]);
            gearN[bu][bi] = null;
            return coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gearN, comps: benched.comps, loot: benched.loot }));
          });
          if (moved)
            coachApp.logAction(`to-bench ${  moved.kind  }:${  moved.id}`);
        }

        return;
      }

      const unitId = zone.getAttribute("data-unit");
      const idx = dropKind === "slot"
        ? Number(zone.getAttribute("data-n"))
        : coachApp.firstEmptySlot(gear, unitId);
      if (!gear[unitId])
        return;

      if (parts[0] === "slot") {
        const su = parts[1];
        const si = Number(parts[2]);
        if (!gear[su])
          return;

        const moving = gear[su][si];
        if (!moving || (su === unitId && si === idx))
          return;

        if (moving.kind === "comp") {
          const slotCraft = craftWornIncomingResult(coachApp.st, unitId, moving.id, su === unitId
            ? si
            : null);

          if (slotCraft) {
            coachApp.craftUndo = { comps: Object.assign({}, coachApp
              .st
              .comps), gear: sanitizeGear(coachApp
              .st
              .gear), loot: sanitizeLoot(coachApp
              .st
              .loot) };
            gear = slotCraft.gear;
            if (gear[su] && gear[su][si])
              gear[su][si] = null;

            coachApp.setGear(gear);
            return;
          }

        }

        if (idx < 0 || idx > 2)
          return;

        if (moving.kind === "item") {
          const othersBusy = gear[unitId].some((e, i) => e && i !== idx);
          if (moving.id === "tg" && othersBusy)
            return;

          const destEq = gear[unitId][idx];
          const destIsTg = !!(destEq && destEq.kind === "item" && destEq.id === "tg");
          if (holdsTg({ gear: gear }, unitId) && !destIsTg && moving.id !== "tg")
            return;

          const movingItem = ITEM[moving.id];
          const alreadyEmblem = gear[unitId].some((e, i) => e && i !== idx && e.kind === "item" && e.id === moving.id);
          if (movingItem && movingItem.emblem && alreadyEmblem)
            return;

        }

        const dest = gear[unitId][idx];
        gear[unitId][idx] = moving;
        gear[su][si] = dest;
        coachApp.setGear(gear);
        return;
      }

      if (parts[0] === "bench-comp") {
        const cid = parts[1];
        if (!(coachApp.st.comps[cid] > 0))
          return;

        if (holdsTg({ gear: gear }, unitId))
          return;

        const benchCraft = craftWornIncomingResult(coachApp.st, unitId, cid, null);

        if (benchCraft) {
          coachApp.craftUndo = { comps: Object.assign({}, coachApp
            .st
            .comps), gear: sanitizeGear(coachApp
            .st
            .gear), loot: sanitizeLoot(coachApp
            .st
            .loot) };
          coachApp.setSt((p) => {
            const comps = Object.assign({}, p.comps);
            comps[cid] = Math.max(0, (comps[cid] || 0) - 1);
            return coachApp.fitIfCapChanged(p, Object.assign({}, p, { comps: comps, gear: benchCraft.gear }));
          });
          return;
        }

        if (idx < 0 || idx > 2)
          return;

        coachApp.setSt((p) => {
          const gearN = sanitizeGear(p.gear);
          const comps = Object.assign({}, p.comps);
          if (!(comps[cid] > 0) || !gearN[unitId])
            return p;

          comps[cid] = Math.max(0, (comps[cid] || 0) - 1);
          gearN[unitId][idx] = { kind: "comp", id: cid };
          return coachApp.fitIfCapChanged(p, Object.assign({}, p, { comps: comps, gear: gearN }));
        });
        coachApp.logAction(`equip-bench comp:${  cid  } ${  unitId}`);
        return;
      }

      if (parts[0] === "bench-loot") {
        if (idx < 0 || idx > 2)
          return;

        const li = Number(parts[1]);
        const taken = loot[li];
        if (!taken)
          return;

        const takenItem = taken.kind === "item"
          ? ITEM[taken.id]
          : null;
        const alreadyEmblem = gear[unitId].some((e, i) => e && i !== idx && e.kind === "item" && e.id === taken.id);
        if (takenItem && takenItem.emblem && alreadyEmblem)
          return;

        if (taken.id === "tg" && gear[unitId].some(Boolean))
          return;

        if (holdsTg({ gear: gear }, unitId) && taken.id !== "tg")
          return;

        coachApp.setSt((p) => {
          const gearN = sanitizeGear(p.gear);
          const lootN = sanitizeLoot(p.loot);
          const take = lootN[li];
          if (!take || !gearN[unitId])
            return p;

          gearN[unitId][idx] = take;
          lootN.splice(li, 1);
          return coachApp.fitIfCapChanged(p, Object.assign({}, p, { gear: gearN, loot: lootN }));
        });
        coachApp.logAction(`equip-bench ${  taken.kind  }:${  taken.id  } ${  unitId}`);
        return;
      }

      if (parts[0] !== "item" && parts[0] !== "comp")
        return;

      const eq = { kind: parts[0] === "comp"
        ? "comp"
        : "item", id: parts[1] };
      if (!isEquip(eq))
        return;

      if (eq.kind === "comp") {
        const storeCraft = craftWornIncomingResult(coachApp.st, unitId, eq.id, null);

        if (storeCraft) {
          coachApp.craftUndo = { comps: Object.assign({}, coachApp
            .st
            .comps), gear: sanitizeGear(coachApp
            .st
            .gear), loot: sanitizeLoot(coachApp
            .st
            .loot) };
          coachApp.setGear(storeCraft.gear);
          return;
        }

      }

      if (idx < 0 || idx > 2)
        return;

      const eqItem = ITEM[eq.id];
      const alreadyEmblem = gear[unitId].some((e, i) => e && i !== idx && e.kind === "item" && e.id === eq.id);
      if (eq.kind === "item" && eqItem.emblem && alreadyEmblem)
        return;

      if (eq.id === "tg" && gear[unitId].some(Boolean))
        return;

      if (holdsTg({ gear: gear }, unitId))
        return;

      gear[unitId][idx] = eq;
      coachApp.setGear(gear);
    }

    /** Click a unit-card recommended item → put it in that unit's first empty gear slot (no-op if full / already worn). */
    equipRecommended(unitId: string, itemId: string): void {
      if (!unitId || !ITEM[itemId])
        return;

      const eq: Equip = { kind: "item", id: itemId };
      if (!isEquip(eq))
        return;

      let placed = false;
      coachApp.setSt((prev) => {
        const gear = sanitizeGear(prev.gear);
        if (!gear[unitId])
          gear[unitId] = [null, null, null];

        const row = gear[unitId];
        // Duplicate BiS (2× Gargoyle) is allowed while the plan still wants another copy.
        if (!wantsBisItem(prev, unitId, itemId))
          return prev;

        if (holdsTg({ gear: gear }, unitId))
          return prev;

        if (itemId === "tg" && row.some(Boolean))
          return prev;

        const idx = coachApp.firstEmptySlot(gear, unitId);
        if (idx < 0)
          return prev;

        row[idx] = eq;
        placed = true;
        return coachApp.fitIfCapChanged(prev, Object.assign({}, prev, { gear: gear }));
      });
      if (placed)
        coachApp.logAction(`equip-rec ${  itemId  } ${  unitId}`);
    }

    /** Click a unit-card recommended component → craft if it pairs with worn gear, else first empty slot (no-op if blocked). */
    equipRecommendedComp(unitId: string, compId: string): void {
      if (!unitId || !compId)
        return;

      const eq: Equip = { kind: "comp", id: compId };
      if (!isEquip(eq))
        return;

      const crafted = craftWornIncomingResult(coachApp.st, unitId, compId, null);

      if (crafted) {
        coachApp.setGear(crafted.gear);
        coachApp.logAction(`equip-rec-comp ${  compId  } ${  unitId}`);
        return;
      }

      let placed = false;
      coachApp.setSt((prev) => {
        const gear = sanitizeGear(prev.gear);
        if (!gear[unitId])
          gear[unitId] = [null, null, null];

        if (holdsTg({ gear: gear }, unitId))
          return prev;

        const idx = coachApp.firstEmptySlot(gear, unitId);
        if (idx < 0)
          return prev;

        gear[unitId][idx] = eq;
        placed = true;
        return coachApp.fitIfCapChanged(prev, Object.assign({}, prev, { gear: gear }));
      });
      if (placed)
        coachApp.logAction(`equip-rec-comp ${  compId  } ${  unitId}`);
    }

    removeBenchDrag(raw: string): void {
      const parts = String(raw || "").split(":");

      if (parts[0] === "bench-comp") {
        coachApp.addComp(parts[1], -1);
        return;
      }

      if (parts[0] === "bench-loot") {
        const i = Number(parts[1]);
        const preview = sanitizeLoot(coachApp
          .st
          .loot);
        if (i < 0 || i >= preview.length)
          return;

        const removed = preview[i];
        coachApp.setSt((p) => {
          const loot = sanitizeLoot(p.loot);
          if (i < 0 || i >= loot.length)
            return p;

          loot.splice(i, 1);
          return coachApp.fitIfCapChanged(p, Object.assign({}, p, { loot: loot }));
        });
        if (removed)
          coachApp.logAction(`remove-bench ${  removed.kind  }:${  removed.id}`);
      }

    }

    resetAll(): void {
      const keepSet = coachApp
        .st
        .set;
      const keepStrat = coachApp
        .st
        .strategy;
      coachApp.actionLog = [];
      coachApp.craftUndo = null;
      coachApp.pick = null;
      coachApp.slotPick = null;
      coachApp.refTab = null;
      coachApp.recipe = null;
      coachApp.moving = false;
      coachApp.historyOpen = false;
      coachApp.loadOpen = false;
      coachApp.loadError = "";
      coachApp.loadDraft = "";
      coachApp.clearHpStageTimer();
      const next = defaultState();
      const resolved = resolveSetAndStrategy(keepSet || next.set, keepStrat || next.strategy);
      next.set = resolved.set;
      next.strategy = resolved.strategy;
      applyActiveFromState(next);
      coachApp.pendingHp = null;
      coachApp.dispatchGameEvent({
        type: "StateReplaced",
        state: gameStateFactory.fromCoachState(next)
      });
    }

    clearHpStageTimer(): void {

      if (coachApp.hpStageTimer != null) {
        clearTimeout(coachApp.hpStageTimer);
        coachApp.hpStageTimer = null;
      }

    }

    /**
     * Queue an HP value; after 2s of quiet, emit one HpChanged with the net value.
     * Engine advances the round iff HP decreased vs stored GameState.
     */
    queueHpChanged(hp: number): void {
      const next = Math.max(0, Math.floor(hp));
      coachApp.pendingHp = next;
      coachApp.statDraft = Object.assign({}, coachApp.statDraft, { hp: String(next) });
      coachApp.clearHpStageTimer();
      coachApp.hpStageTimer = setTimeout(() => {
        coachApp.hpStageTimer = null;
        const finalHp = coachApp.pendingHp;
        coachApp.pendingHp = null;
        if (finalHp == null)
          return;

        coachApp.dispatchGameEvent({ type: "HpChanged", hp: finalHp });
      }, HP_STAGE_BUMP_MS);
      coachApp.render();
    }

    /** Advance one playable stage (manual INCREMENT; skips carousel/special rounds). */
    incStage(): void {
      coachApp.dispatchGameEvent({ type: "StageIncrement" });
    }

    clampStat(n: number, min: number, max?: number | null): string {
      if (n < min)
        n = min;

      if (max != null && n > max)
        n = max;

      return String(n);
    }

    render(): void {
      const active = document.activeElement;
      const keepId = active && active.id
        ? active.id
        : null;
      const field = active as HTMLInputElement | null;
      const selStart = keepId && field && typeof field.selectionStart === "number"
        ? field.selectionStart
        : null;
      const selEnd = keepId && field && typeof field.selectionEnd === "number"
        ? field.selectionEnd
        : null;

      const placed = coachApp
        .st
        .placed || [];
      // Domain path: pure IStrategy.recommend(GameState) → format to legacy SuggestedAction[] / DecideResult.
      const gs = coachApp.gs;
      const strat = resolveStrategy(gs.setId, gs.strategyId);
      const rec = strat.recommend(gs);
      const actions = coachFormatter.formatRecommendations(rec);
      const focus = coachFormatter.formatFocus(rec);
      const spots: PlacementNotes = {
        notes: rec
          .positioning
          .slice(),
        bad: Object.assign({}, rec.placementBad)
      };
      const built = rec.builds;
      coachApp.pendingActionApply = coachView.movesInDisplayOrder(actions);
      coachApp.pendingCraftApply = (built.builds || []).slice();

      coachApp
        .root
        .innerHTML = coachView.page(placed, focus, spots, actions);

      coachApp.bindHex();
      coachApp.bindCraftGrid();

      if (keepId) {
        const el = document.getElementById(keepId);

        if (el) {
          el.focus();
          const input = el as HTMLInputElement;

          if (selStart != null && input.setSelectionRange) {
            try { input.setSelectionRange(selStart, selEnd); } catch (e) { /* ignore */ }
          }

        }

      }

    }

    hexAt(clientX: number, clientY: number): PosCoord | null {
      const svg = coachApp.svgEl;
      if (!svg)
        return null;

      const ctm = svg.getScreenCTM();
      if (!ctm)
        return null;

      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const loc = pt.matrixTransform(ctm.inverse());
      const g = coachView.hexGeom();
      let best: PosCoord | null = null, bestD = g.R * g.R;
      for (let r = 0; r < g.rows; r++) {
        for (let c = 0; c < g.cols; c++) {
          const xy = g.ctr(r, c);
          const d = (loc.x - xy[0]) * (loc.x - xy[0]) + (loc.y - xy[1]) * (loc.y - xy[1]);

          if (d < bestD) { bestD = d; best = [r, c]; }

        }
      }
      return best;
    }

    paintDrag(): void {
      if (!coachApp.svgEl)
        return;

      const selKey = coachApp.pick
        ? coachApp
          .pick
          .join(",")
        : "";
      const moveKey = coachApp.moving && coachApp.pick
        ? coachApp
          .pick
          .join(",")
        : "";
      const overKey = coachApp.dragOver
        ? coachApp
          .dragOver
          .join(",")
        : "";
      const dragKey = coachApp.dragging
        ? coachApp
          .dragging
          .join(",")
        : "";
      coachApp
        .svgEl
        .querySelectorAll("g[data-hex]")
        .forEach((g) => {
        const key = g.getAttribute("data-hex");
        const isOver = overKey === key;
        const isDrag = dragKey === key;
        const isSel = selKey === key || moveKey === key;
        (g as SVGElement)
          .style
          .opacity = isDrag
          ? "0.55"
          : "1";
        const base = g.querySelector("polygon");
        if (base)
          base.setAttribute("fill", isSel || isOver
          ? "var(--fill-accent-subtle)"
          : "var(--bg-subtle)");
      });
    }

    chooseHex(r: number, c: number): void {

      if (coachApp.moving && coachApp.pick) {

        if (coachApp.pick[0] === r && coachApp.pick[1] === c) { coachApp.moving = false; coachApp.render(); return; }

        coachApp.applyMove(coachApp.pick, [r, c]);
        return;
      }

      coachApp.moving = false;
      coachApp.slotPick = null;
      coachApp.pick = coachApp.pick && coachApp.pick[0] === r && coachApp.pick[1] === c
        ? null
        : [r, c];
      coachApp.render();
    }

    bindHex(): void {
      coachApp.svgEl = document.getElementById("hex-board") as unknown as SVGSVGElement | null;
      if (!coachApp.svgEl)
        return;

      coachApp
        .svgEl
        .addEventListener("pointermove",  (e: PointerEvent) => {
        const d = coachApp.dragRef;
        if (!d)
          return;

        if (!d.active) {
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8)
            return;

          d.active = true;
          coachApp.dragging = d.from;
          coachApp.paintDrag();
          return;
        }

        const hit = coachApp.hexAt(e.clientX, e.clientY);
        const same = coachApp.dragOver && hit && coachApp.dragOver[0] === hit[0] && coachApp.dragOver[1] === hit[1];

        if (!same) { coachApp.dragOver = hit; coachApp.paintDrag(); }

      });
      coachApp
        .svgEl
        .addEventListener("pointerup", (e) => {
        const d = coachApp.dragRef;
        coachApp.dragRef = null;

        if (!d) { coachApp.dragging = null; coachApp.dragOver = null; return; }

        if (!d.active) {
          coachApp.dragging = null;
          coachApp.dragOver = null;
          coachApp.skipClick = true;
          setTimeout(() => { coachApp.skipClick = false; }, 0);
          coachApp.chooseHex(d.from[0], d.from[1]);
          return;
        }

        coachApp.skipClick = true;
        const hit = coachApp.hexAt(e.clientX, e.clientY);
        if (hit && (hit[0] !== d.from[0] || hit[1] !== d.from[1]))
          coachApp.applyMove(d.from, hit);
        else { coachApp.dragging = null; coachApp.dragOver = null; coachApp.render(); }
        setTimeout(() => { coachApp.skipClick = false; }, 0);
      });
      coachApp
        .svgEl
        .addEventListener("pointercancel",  () => {
        coachApp.dragRef = null;
        coachApp.dragging = null;
        coachApp.dragOver = null;
        coachApp.render();
      });
      coachApp
        .svgEl
        .addEventListener("click", (e) => {
        const g = (e.target as Element).closest("[data-hex]");
        if (!g || !coachApp
          .svgEl
          .contains(g))
          return;

        if (coachApp.skipClick) { coachApp.skipClick = false; return; }

        coachApp.chooseHex(Number(g.getAttribute("data-r")), Number(g.getAttribute("data-c")));
      });
      coachApp
        .svgEl
        .querySelectorAll("g[data-hex]")
        .forEach((g) => {
        g.addEventListener("pointerdown",  (e: PointerEvent) => {
          if (e.button != null && e.button !== 0)
            return;

          const r = Number(g.getAttribute("data-r"));
          const c = Number(g.getAttribute("data-c"));
          const occ = (coachApp
            .st
            .placed || []).find((p) => p.pos[0] === r && p.pos[1] === c);
          if (!occ)
            return;

          coachApp.dragRef = { from: [r, c], x: e.clientX, y: e.clientY, active: false };
          try { coachApp
            .svgEl
            .setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        });
      });
    }

    selectStatInput(el: HTMLInputElement | null | undefined): void {
      if (!el || el.getAttribute("data-act") !== "stat-input")
        return;

      const key = el.getAttribute("data-key");
      if (["gold", "hp", "xp", "reforger"].indexOf(key) < 0)
        return;

      try { el.select(); } catch (err) { /* ignore */ }
    }

    bindCraftGrid(): void {
      const grid = document.getElementById("craft-grid");
      if (!grid)
        return;

      grid.addEventListener("mouseover", (e) => {
        const cell = (e.target as Element).closest("[data-row][data-col]");
        if (!cell || !grid.contains(cell))
          return;

        const row = cell.getAttribute("data-row");
        const col = cell.getAttribute("data-col");
        grid
          .querySelectorAll(".lit")
          .forEach((el) => { el
          .classList
          .remove("lit"); });
        grid
          .querySelectorAll(`[data-row="${  row  }"]`)
          .forEach((el) => { el
          .classList
          .add("lit"); });
        grid
          .querySelectorAll(`[data-col="${  col  }"]`)
          .forEach((el) => { el
          .classList
          .add("lit"); });
      });
      grid.addEventListener("mouseleave",  () => {
        grid
          .querySelectorAll(".lit")
          .forEach((el) => { el
          .classList
          .remove("lit"); });
      });
    }

    benchDrag: string | null = null;

    dragPayload = "";

    clearDropOn(): void {
      coachApp
        .root
        .querySelectorAll(".drop-on")
        .forEach((n) => { n
        .classList
        .remove("drop-on"); });
    }

    markDropOn(zone: Element | null | undefined): void {
      coachApp.clearDropOn();
      if (!zone)
        return;

      zone
        .classList
        .add("drop-on");

      if (zone.getAttribute("data-drop") === "bench") {
        const bar = zone.querySelector(".bench-bar");
        if (bar)
          bar
            .classList
            .add("drop-on");
      }

    }
  boot(): void {

      coachApp
        .root
        .addEventListener("focusin", (e) => {
        coachApp.selectStatInput(e.target as HTMLInputElement | null);
      });
      coachApp
        .root
        .addEventListener("click", (e) => {
        const rawIn = e.target as Node | null;
        const elIn = rawIn && rawIn.nodeType === 1
          ? rawIn as HTMLInputElement
          : (rawIn && (rawIn as ChildNode).parentElement) as HTMLInputElement | null;
        coachApp.selectStatInput(elIn);
      });

      coachApp
        .root
        .addEventListener("click", (e) => {
        // Clicks on button label text can target a Text node (no .closest) — climb to Element.
        const raw = e.target as Node | null;
        const from = raw && raw.nodeType === 1
          ? raw as Element
          : (raw && (raw as ChildNode).parentElement);
        if (!from)
          return;

        const stop = from.closest("[data-stop]");
        const t = from.closest("[data-act]");

        if (t && t.getAttribute("data-act") === "recipe") {
          e.stopPropagation();
          const key = t.getAttribute("data-key");
          coachApp.recipe = coachApp.recipe === key
            ? null
            : key;
          coachApp.render();
          return;
        }

        if (t && t.getAttribute("data-act") === "clear-recipe") {
          coachApp.recipe = null;
          coachApp.render();
          return;
        }

        if (stop)
          return;

        if (!t)
          return;

        const act = t.getAttribute("data-act");
        const id = t.getAttribute("data-id");
        const v = t.getAttribute("data-v");
        const n = Number(t.getAttribute("data-n"));
        const d = Number(t.getAttribute("data-d"));

        if (act === "fold") {
          coachApp.folded[id] = !coachApp.folded[id];
          coachApp.render();
          return;
        }
        else if (act === "level")
          coachApp.setLevel(v);
        else if (act === "stage-s") {
          coachApp.logAction(`stage-s ${  v}`);
          const r = parseInt(String(coachApp
            .st
            .stage).split("-")[1] || String(ROUND_MIN), PARSE_INT_RADIX);
          const round = Number.isFinite(r) && r >= ROUND_MIN && r <= ROUND_MAX
            ? r
            : ROUND_MIN;
          // Engine normalizes carousel/special rounds on StageSet.
          coachApp.dispatchGameEvent({ type: "StageSet", stage: `${v}-${round}` });
        }
        else if (act === "stage-r") {
          coachApp.logAction(`stage-r ${  v}`);
          const s = parseInt(String(coachApp
            .st
            .stage).split("-")[0] || String(STAGE_MIN), PARSE_INT_RADIX);
          const stage = Number.isFinite(s)
            ? s
            : STAGE_MIN;
          // Pass raw round (incl. 4/7); GameEngine.normalizeStage bumps carousel/special.
          coachApp.dispatchGameEvent({ type: "StageSet", stage: `${stage}-${num(v, 1)}` });
        }
        else if (act === "undo-event") {
          coachApp.undoLastEvent();
        }
        else if (act === "level-inc") {
          let i = LEVELS.indexOf(String(coachApp
            .st
            .level));
          if (i < 0)
            i = 0;

          if (i < LEVELS.length - 1)
            coachApp.setLevel(LEVELS[i + 1]);
        }
        else if (act === "stage-inc") {
          coachApp.logAction("stage-inc");
          coachApp.incStage();
        }
        else if (act === "players-dec") {
          const p = coachApp.st;
          let i = PLAYERS.indexOf(String(p.players));
          if (i < 0)
            i = PLAYERS.length - 1;

          coachApp.dispatchGameEvent({
            type: "PlayersChanged",
            players: num(PLAYERS[Math.max(0, i - 1)], 8)
          });
        }
        else if (act === "players") {
          coachApp.logAction(`players ${  v}`);
          coachApp.dispatchGameEvent({ type: "PlayersChanged", players: num(v, 8) });
        }
        else if (act === "stat-delta" || act === "stat-set") {
          const key = t.getAttribute("data-key") as StatKey;
          const min = Number(t.getAttribute("data-min"));
          const max = t.hasAttribute("data-max")
            ? Number(t.getAttribute("data-max"))
            : undefined;
          const setTo = act === "stat-set"
            ? Number(t.getAttribute("data-v"))
            : null;
          const delta = act === "stat-delta"
            ? Number(t.getAttribute("data-d"))
            : 0;
          if (act === "stat-delta" && !Number.isFinite(delta))
            return;

          const hi = key === "xp"
            ? Math.max(0, xpCap(num(coachApp
              .st
              .level, 3), !!coachApp
              .st
              .cheapLevels) - 1)
            : max;
          const rawVal = setTo != null && Number.isFinite(setTo)
            ? setTo
            : num(coachApp.st[key], 0) + delta;
          const clamped = Number(coachApp.clampStat(rawVal, min, hi));
          if (act === "stat-set" && setTo != null)
            coachApp.logAction(`set-${  key  } ${  setTo}`);
          else if (act === "stat-delta")
            coachApp.logAction(`${  key  } ${  delta >= 0
            ? "+"
            : ""  }${  delta}`);

          if (key === "hp")
            coachApp.queueHpChanged(clamped);
          else if (key === "gold")
            coachApp.dispatchGameEvent({ type: "GoldChanged", gold: clamped });
          else if (key === "xp")
            coachApp.dispatchGameEvent({ type: "XpChanged", xp: clamped });
          else if (key === "reforger")
            coachApp.dispatchGameEvent({ type: "ReforgerChanged", reforger: clamped });
          else
            coachApp.setSt((p) => {
              const next = Object.assign({}, p);
              next[key] = coachApp.clampStat(rawVal, min, hi);
              return next;
            });
        }
        else if (act === "toggle-unit")
          coachApp.toggleUnit(id);
        else if (act === "cycle-star") {
          const curCycle = coachApp.st.stars[id] || 0;
          coachApp.setStar(id, curCycle >= 3
            ? 0
            : curCycle + 1);
        }
        else if (act === "star") {
          const cur = coachApp.st.stars[id] || 0;
          coachApp.setStar(id, cur === n
            ? 0
            : n);
        }
        else if (act === "extras") {
          const extraN = Number(t.getAttribute("data-extra"));
          const want = Number.isFinite(extraN)
            ? extraN
            : n;
          const curStars = coachApp.st.stars[id] || 0;
          // Unowned: extras "1" activates ★1 (extras stay 0); 2–5 are no-ops until owned.
          // 1★: extras "2" promotes to ★2 (setStar); extras "3" promotes via setExtras rule;
          // other values set extras (1/4/5), and setExtras clears that unit on ★2 promote.

          if (curStars === 0) {
            if (want === 1)
              coachApp.setStar(id, 1);
          } else if (curStars === 1 && want === 2) {
            coachApp.setStar(id, 2);
          } else {
            coachApp.setExtras(id, want);
          }

        }
        else if (act === "equip-rec")
          coachApp.equipRecommended(t.getAttribute("data-unit"), t.getAttribute("data-item"));
        else if (act === "equip-rec-comp")
          coachApp.equipRecommendedComp(t.getAttribute("data-unit"), t.getAttribute("data-comp"));
        else if (act === "to-bench") {

          if (coachApp.skipClick) { coachApp.skipClick = false; return; }

          const kind = t.getAttribute("data-drag");
          if (kind !== "comp" && kind !== "item")
            return;

          coachApp.applyEquip(`${kind  }:${  id}`, {
            getAttribute: (attr: string): string | null => (
              attr === "data-drop"
                ? "bench"
                : null
            )
          });
        }
        else if (act === "add-comp")
          coachApp.addComp(id, d);
        else if (act === "craft") {
          const b = coachApp.pendingCraftApply[Number(t.getAttribute("data-i"))];
          if (b)
            coachApp.craftItem(b.item, b.unit, b.off || null);
        }
        else if (act === "place-comp") {
          coachApp.placeCompOnUnit(id, t.getAttribute("data-unit"), t.getAttribute("data-from") || null);
        }
        else if (act === "place-loot") {
          coachApp.placeLootOnUnit(t.getAttribute("data-i"), t.getAttribute("data-unit"));
        }
        else if (act === "apply-move") {
          const move = coachApp.pendingActionApply[Number(t.getAttribute("data-i"))];
          if (move)
            coachApp.applyMoveAction(move);
        }
        else if (act === "toggle-randomize") {
          const box = (t.tagName === "INPUT"
            ? t
            : t.querySelector("input[type='checkbox']")) as HTMLInputElement | null;
          const on = box
            ? !!box.checked
            : !coachApp
              .st
              .randomize;
          coachApp.logAction(`randomize ${  on
            ? "on"
            : "off"}`);
          coachApp.dispatchGameEvent({ type: "FlagChanged", flag: "randomize", value: on });
          return;
        }
        else if (act === "toggle-interest") {
          const interestBox = (t.tagName === "INPUT"
            ? t
            : t.querySelector("input[type='checkbox']")) as HTMLInputElement | null;
          const interestOn = interestBox
            ? !!interestBox.checked
            : !coachApp
              .st
              .interestDisabled;
          coachApp.logAction(`interest-disabled ${  interestOn
            ? "on"
            : "off"}`);
          coachApp.dispatchGameEvent({ type: "FlagChanged", flag: "interestDisabled", value: interestOn });
          return;
        }
        else if (act === "toggle-cheap-levels") {
          const cheapBox = (t.tagName === "INPUT"
            ? t
            : t.querySelector("input[type='checkbox']")) as HTMLInputElement | null;
          const cheapOn = cheapBox
            ? !!cheapBox.checked
            : !coachApp
              .st
              .cheapLevels;
          coachApp.logAction(`cheap-levels ${  cheapOn
            ? "on"
            : "off"}`);
          const p = coachApp.st;
          coachApp.dispatchGameEventBatch([
            { type: "FlagChanged", flag: "cheapLevels", value: cheapOn },
            { type: "XpChanged", xp: clampXp(p.level, p.xp, cheapOn) }
          ]);
          return;
        }
        else if (act === "toggle-hide-optional-order") {
          const hideBox = (t.tagName === "INPUT"
            ? t
            : t.querySelector("input[type='checkbox']")) as HTMLInputElement | null;
          const hideOn = hideBox
            ? !!hideBox.checked
            : !coachApp
              .st
              .hideOptionalOrderSteps;
          coachApp.logAction(`hide-seraphine-step ${  hideOn
            ? "on"
            : "off"}`);
          coachApp.dispatchGameEvent({
            type: "FlagChanged",
            flag: "hideOptionalOrderSteps",
            value: hideOn
          });
          return;
        }
        else if (act === "history") {
          coachApp.historyOpen = !coachApp.historyOpen;

          if (coachApp.historyOpen) {
            coachApp.loadOpen = false;
            coachApp.loadError = "";
            coachApp.refTab = null;
            coachApp.recipe = null;
          }

          coachApp.render();
        }
        else if (act === "close-history") {
          coachApp.historyOpen = false;
          coachApp.render();
        }
        else if (act === "copy-history") {
          const ta = document.getElementById("game-file-export") as HTMLTextAreaElement | null;
          const text = ta
            ? ta.value
            : coachApp.formatGameFile();

          if (navigator.clipboard && navigator
            .clipboard
            .writeText) {
            navigator
              .clipboard
              .writeText(text)
              .catch(() => { /* ignore */ });
          }

          return;
        }
        else if (act === "load-game") {
          coachApp.loadOpen = !coachApp.loadOpen;

          if (coachApp.loadOpen) {
            coachApp.historyOpen = false;
            coachApp.refTab = null;
            coachApp.recipe = null;
            coachApp.loadError = "";
            coachApp.loadDraft = "";
          }

          coachApp.render();
        }
        else if (act === "close-load") {
          coachApp.loadOpen = false;
          coachApp.loadError = "";
          coachApp.loadDraft = "";
          coachApp.render();
        }
        else if (act === "save-load") {
          const ta = document.getElementById("game-file-import") as HTMLTextAreaElement | null;
          const text = ta
            ? ta.value
            : coachApp.loadDraft;
          coachApp.loadDraft = text;
          const result = coachApp.loadGameFile(text);

          if (!result.ok) {
            coachApp.loadError = result.error || "Could not load game file";
            coachApp.loadOpen = true;
            coachApp.render();
          }

          return;
        }
        else if (act === "reset")
          coachApp.resetAll();
        else if (act === "suggest") {
          coachApp.logAction("suggest-layout");
          coachApp.suggestLayout();
        }
        else if (act === "put-hex")
          coachApp.putOnHex(id, n);
        else if (act === "cancel-move") { coachApp.moving = false; coachApp.render(); }
        else if (act === "start-move") { coachApp.moving = true; coachApp.render(); }
        else if (act === "remove-hex")
          coachApp.removeOnHex();
        else if (act === "rail") {
          coachApp.refTab = coachApp.refTab === id
            ? null
            : id;
          coachApp.recipe = null;

          if (coachApp.refTab) {
            coachApp.historyOpen = false;
            coachApp.loadOpen = false;
            coachApp.loadError = "";
          }

          coachApp.render();
        }
        else if (act === "close-modal") {
          coachApp.refTab = null;
          coachApp.recipe = null;
          coachApp.render();
        }

      });

      coachApp
        .root
        .addEventListener("change", (e) => {
        const t = e.target as HTMLSelectElement | null;
        if (!t)
          return;

        const act = t.getAttribute("data-act");

        if (act === "set") {
          const resolved = resolveSetAndStrategy(t.value, "");
          applyActiveFromState(resolved);
          coachApp.logAction(`set ${  resolved.set}`);
          const p = coachApp.st;
          let next = Object.assign({}, p, { set: resolved.set, strategy: resolved.strategy });
          next = isolateRoster(next);
          next.placed = suggestPositions(next.placed || [], next);
          const events: GameEvent[] = [{
            type: "SetChanged",
            setId: resolved.set,
            strategyId: resolved.strategy || undefined
          }];
          events.push(...coachApp
            .coachDiffEvents(p, next)
            .filter((e) => e.type !== "SetChanged"));
          coachApp.dispatchGameEventBatch(events);
          return;
        }

        if (act !== "strategy")
          return;

        if (!coachApp
          .st
          .set)
          return;

        const resolvedStrat = resolveSetAndStrategy(coachApp
          .st
          .set, t.value);
        applyActiveFromState(resolvedStrat);
        coachApp.logAction(`strategy ${  resolvedStrat.strategy}`);
        coachApp.dispatchGameEvent({ type: "StrategyChanged", strategyId: resolvedStrat.strategy });
      });

      coachApp
        .root
        .addEventListener("input", (e) => {
        const t = e.target as HTMLInputElement | null;
        if (!t || t.getAttribute("data-act") !== "stat-input")
          return;

        const key = t.getAttribute("data-key") as StatKey;
        const min = Number(t.getAttribute("data-min"));
        const max = t.hasAttribute("data-max")
          ? Number(t.getAttribute("data-max"))
          : undefined;
        const raw = t.value;

        if (raw === "") {
          coachApp.setSt((p) => { const n2 = Object.assign({}, p); n2[key] = ""; return n2; });
          return;
        }

        if (!/^\d+$/.test(raw)) { coachApp.render(); return; }

        const parsed = parseInt(raw, 10);
        if (!Number.isFinite(parsed))
          return;

        const hi = key === "xp"
          ? Math.max(0, xpCap(num(coachApp
            .st
            .level, 3), !!coachApp
            .st
            .cheapLevels) - 1)
          : max;
        const clamped = Number(coachApp.clampStat(parsed, min, hi));
        if (key === "hp")
          coachApp.queueHpChanged(clamped);
        else if (key === "gold")
          coachApp.dispatchGameEvent({ type: "GoldChanged", gold: clamped });
        else if (key === "xp")
          coachApp.dispatchGameEvent({ type: "XpChanged", xp: clamped });
        else if (key === "reforger")
          coachApp.dispatchGameEvent({ type: "ReforgerChanged", reforger: clamped });
        else
          coachApp.setSt((p) => {
            const n2 = Object.assign({}, p);
            n2[key] = coachApp.clampStat(parsed, min, hi);
            return n2;
          });
      });

      window.addEventListener("keydown", (e) => {

        const modalOpen = !!(coachApp.refTab || coachApp.historyOpen || coachApp.loadOpen);

        if (e.key === "Escape" && modalOpen) {
          coachApp.refTab = null;
          coachApp.recipe = null;
          coachApp.historyOpen = false;
          coachApp.loadOpen = false;
          coachApp.loadError = "";
          coachApp.render();
        }

      });

      coachApp
        .root
        .addEventListener("dragstart", (e) => {
        const el = (e.target as Element).closest("[data-drag]");
        if (!el || !coachApp
          .root
          .contains(el) || !e.dataTransfer)
          return;

        const kind = el.getAttribute("data-drag");
        coachApp.slotDrop = false;
        coachApp.slotDrag = kind === "slot"
          ? { unit: el.getAttribute("data-unit"), n: Number(el.getAttribute("data-n")) }
          : null;
        coachApp.benchDrag = kind === "bench-comp" || kind === "bench-loot"
          ? kind
          : null;
        coachApp.dragPayload = kind === "slot"
          ? `slot:${  el.getAttribute("data-unit")  }:${  el.getAttribute("data-n")}`
          : kind === "bench-loot"
            ? `bench-loot:${  el.getAttribute("data-i")}`
            : `${kind  }:${  el.getAttribute("data-id")}`;
        try {
          e
            .dataTransfer
            .setData("text/plain", coachApp.dragPayload);
          e
            .dataTransfer
            .setData("text", coachApp.dragPayload);
        } catch (err) { /* IE */ }
        e
          .dataTransfer
          .effectAllowed = kind === "slot" || coachApp.benchDrag
          ? "move"
          : "copy";
      });

      coachApp
        .root
        .addEventListener("dragover", (e) => {
        const zone = (e.target as Element).closest("[data-drop]");
        if (!zone || !coachApp
          .root
          .contains(zone))
          return;

        e.preventDefault();
        e.stopPropagation();
        // dropEffect must match effectAllowed or the browser rejects the drop.

        if (e.dataTransfer) {
          const allow = String(e
            .dataTransfer
            .effectAllowed || "");
          const allowMove = allow === "move" || allow.indexOf("move") === 0;
          const draggingSlot = !!(coachApp.slotDrag || coachApp.benchDrag);
          e
            .dataTransfer
            .dropEffect = allowMove && draggingSlot
            ? "move"
            : "copy";
        }

        coachApp.markDropOn(zone);
      });

      coachApp
        .root
        .addEventListener("drop", (e) => {
        const zone = (e.target as Element).closest("[data-drop]");
        if (!zone || !coachApp
          .root
          .contains(zone))
          return;

        e.preventDefault();
        e.stopPropagation();
        coachApp.slotDrop = true;
        coachApp.clearDropOn();
        let raw = "";
        try { raw = (e.dataTransfer && (e
          .dataTransfer
          .getData("text/plain") || e
          .dataTransfer
          .getData("text"))) || ""; } catch (err) { raw = ""; }
        coachApp.applyEquip(raw || coachApp.dragPayload, zone);
      });

      coachApp
        .root
        .addEventListener("dragend", (e) => {
        coachApp.clearDropOn();
        const info = coachApp.slotDrag;
        const bKind = coachApp.benchDrag;
        const dropped = coachApp.slotDrop;
        const payload = coachApp.dragPayload;
        coachApp.slotDrag = null;
        coachApp.benchDrag = null;
        coachApp.slotDrop = false;
        coachApp.dragPayload = "";
        // Suppress the click that browsers fire after a completed drag on store chips.

        if (payload.indexOf("comp:") === 0 || payload.indexOf("item:") === 0) {
          coachApp.skipClick = true;
          setTimeout(() => { coachApp.skipClick = false; }, 0);
        }

        if (bKind && !dropped) {
          const underB = document.elementFromPoint(e.clientX, e.clientY);
          const zoneB = underB && underB.closest
            ? underB.closest("[data-drop]")
            : null;

          if (zoneB && coachApp
            .root
            .contains(zoneB)) {
            coachApp.applyEquip(payload, zoneB);
            return;
          }

          coachApp.removeBenchDrag(payload);
          return;
        }

        if (!info || dropped)
          return;

        const under = document.elementFromPoint(e.clientX, e.clientY);
        const zone = under && under.closest
          ? under.closest("[data-drop]")
          : null;

        if (zone && coachApp
          .root
          .contains(zone)) {
          coachApp.applyEquip(`slot:${  info.unit  }:${  info.n}`, zone);
          return;
        }

        const gear = sanitizeGear(coachApp
          .st
          .gear);
        if (!gear[info.unit])
          return;

        gear[info.unit][info.n] = null;
        coachApp.setGear(gear);
      });

      coachApp.loadState();

      coachApp.render();
  }
}
const coachApp = new CoachApp();
coachApp.boot();
