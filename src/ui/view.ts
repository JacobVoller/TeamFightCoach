/* HTML / view templates for Team Fight Coach. */

/** UI layout / icon sizes (file-local; not domain economy numbers). */
const VIEW_PORTRAIT_EM_MIN = 0.8;
const VIEW_GLYPH_W_FALLBACK = 1.0049;
const VIEW_HEX_CAP_HALF = 0.38;
const VIEW_HALF = 0.5;
const VIEW_PCT = 100;
/** sRGB relative-luminance constants (WCAG). */
const VIEW_SRGB_CHANNEL = 255;
const VIEW_SRGB_LINEAR_CUT = 0.03928;
const VIEW_SRGB_LINEAR_DIV = 12.92;
const VIEW_SRGB_GAMMA_ADD = 0.055;
const VIEW_SRGB_GAMMA_DIV = 1.055;
const VIEW_SRGB_GAMMA_EXP = 2.4;
const VIEW_SRGB_LUMA_R = 0.2126;
const VIEW_SRGB_LUMA_G = 0.7152;
const VIEW_SRGB_LUMA_B = 0.0722;
const VIEW_SRGB_INK_CUT = 0.45;
const VIEW_SPRITE_RADIUS_FRAC = 0.12;
const VIEW_MONO_FONT_FRAC = 0.42;
const VIEW_COMP_MARK_FRAC = 0.28;
const VIEW_EMBLEM_MARK_FRAC = 0.32;
const VIEW_RICH_ICON = 22;
const VIEW_HEX_R = 26;
const VIEW_HEX_OX = 4;
const VIEW_HEX_OY = 8;
const VIEW_HEX_COLS = 7;
const VIEW_HEX_ROWS = 4;
const VIEW_HEX_PAD = 12;
const VIEW_HEX_ROW_GAP = 1.5;
const VIEW_HEX_DEG = 60;
const VIEW_HEX_DEG_OFFSET = 30;
const VIEW_HEX_DEG_CIRCLE = 180;
const VIEW_HEX_LETTER_INSET = 7.5;
/** Opaque colour the Units cards sit on (.callout rgba(255,255,255,.04) over --fill-bg #161616). */
const VIEW_CARD_BACKDROP_CH = 31;
const VIEW_CARD_BACKDROP_RGB = [VIEW_CARD_BACKDROP_CH, VIEW_CARD_BACKDROP_CH, VIEW_CARD_BACKDROP_CH];
const VIEW_RGBA_RE = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/;
const VIEW_ICON_RANK = 32;
const VIEW_ICON_RECIPE = 36;
const VIEW_ICON_CRAFT = 28;
const VIEW_ICON_CRAFT_HEAD = 22;
const VIEW_STEP_LARGE = 10;
const VIEW_STEP_MED = 5;
const VIEW_ICON_BENCH = 28;
const VIEW_ICON_REC = 26;
const VIEW_ICON_COMP_NEED = 18;
const VIEW_ICON_SLOT = 28;
const VIEW_CHIP_DIM = 0.7;
const VIEW_PORTRAIT_CHIP = 72;
const VIEW_STORE_ICON = 36;
const VIEW_ACTION_ICON = 18;
const VIEW_PICKER_PORTRAIT = 36;

/** Store finished-item group order (left → right). */
const STORE_ITEM_GROUP_ORDER: StoreItemGroup[] = ["ap", "ad", "hybrid", "tank"];
const STORE_ITEM_GROUP_LABEL: Record<StoreItemGroup, string> = {
  ap: "AP",
  ad: "AD",
  hybrid: "Hybrid",
  tank: "Tank"
};
/* ITEM EFFECTS modal: stat groups, in display order. A finished item grants the stat of each of its
   two components, so it is listed under every effect its components give (Gargoyle: Armor and MR). */
const ITEM_EFFECT_ORDER: Array<{ id: string; label: string }> = [
  { id: "ad", label: "Attack Damage" },
  { id: "ap", label: "Ability Power" },
  { id: "as", label: "Attack Speed" },
  { id: "crit", label: "Crit" },
  { id: "mana", label: "Mana" },
  { id: "hp", label: "Health" },
  { id: "armor", label: "Armor" },
  { id: "mr", label: "Magic Resist" }
];
const COMP_EFFECT: Record<string, string> = {
  sword: "ad",
  rod: "ap",
  bow: "as",
  gloves: "crit",
  tear: "mana",
  belt: "hp",
  vest: "armor",
  cloak: "mr"
};
/**
 * Store group pill backgrounds — theme-adjacent, not the primary gold accent.
 * Foreground is chosen for contrast in `contrastInk`.
 */
const STORE_ITEM_GROUP_PILL: Record<StoreItemGroup, string> = {
  ap: "#7b6cf0",
  ad: "#e07a5f",
  hybrid: "#3db8a8",
  tank: "#5b7c99"
};
/**
 * Overrides when item stats do not land in the intended Store group.
 * Listed in the change report for human review.
 */
const STORE_ITEM_GROUP_OVERRIDES: Record<string, StoreItemGroup> = {
  // AP + attack speed (Hybrid by stats) but played as AP carry items.
  nashor: "ap",
  void: "ap",
  // Tank-role items that grant AP/mana (or AS) so stats alone would mis-bucket them.
  crown: "tank",
  spark: "tank",
  helm: "tank",
  vow: "tank",
  visage: "tank",
  titan: "tank"
};

class CoachView {

    esc(s: string): string {
      return String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    /** Black or near-white ink for max contrast on `bg` (#rgb / #rrggbb). */
    contrastInk(bg: string): string {
      const raw = String(bg || "")
        .replace("#", "")
        .trim();
      let r = 0;
      let g = 0;
      let b = 0;

      if (raw.length === 3) {
        r = parseInt(raw[0] + raw[0], 16);
        g = parseInt(raw[1] + raw[1], 16);
        b = parseInt(raw[2] + raw[2], 16);
      } else if (raw.length >= 6) {
        r = parseInt(raw.slice(0, 2), 16);
        g = parseInt(raw.slice(2, 4), 16);
        b = parseInt(raw.slice(4, 6), 16);
      }

      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b))
        return "#f5f5f5";

      // Relative luminance (sRGB) — pick dark ink on light fills.
      const lin = function(c: number): number {
        const x = c / VIEW_SRGB_CHANNEL;
        return x <= VIEW_SRGB_LINEAR_CUT
          ? x / VIEW_SRGB_LINEAR_DIV
          : Math.pow((x + VIEW_SRGB_GAMMA_ADD) / VIEW_SRGB_GAMMA_DIV, VIEW_SRGB_GAMMA_EXP);
      };
      const L = VIEW_SRGB_LUMA_R * lin(r) + VIEW_SRGB_LUMA_G * lin(g) + VIEW_SRGB_LUMA_B * lin(b);
      return L > VIEW_SRGB_INK_CUT
        ? "#121212"
        : "#f5f5f5";
    }

    storeGroupPillStyle(group: StoreItemGroup): string {
      const bg = STORE_ITEM_GROUP_PILL[group] || STORE_ITEM_GROUP_PILL.hybrid;
      const fg = coachView.contrastInk(bg);
      return `--pill-bg:${  bg  };--pill-fg:${  fg}`;
    }

    /**
     * Priority badge colors = Store group palette for this unit's first BiS item
     * (AP / AD / Hybrid / Tank), so unit #s match the Store pills.
     */
    unitStoreTypeBadgeStyle(u: UnitDef | null | undefined): string {
      const ranked = (u && u.ranked) || [];
      let group: StoreItemGroup = "hybrid";
      for (let i = 0; i < ranked.length; i++) {
        const it = ITEM[ranked[i]];
        if (!it || it.emblem || it.role === "SPECIAL")
          continue;

        group = coachView.storeItemGroup(it);
        break;
      }
      const bg = STORE_ITEM_GROUP_PILL[group] || STORE_ITEM_GROUP_PILL.hybrid;
      const fg = coachView.contrastInk(bg);
      return `--prio-bg:${  bg  };--prio-fg:${  fg}`;
    }

    /**
     * Classify a finished Store item into AP / AD / Hybrid / Tank from `stats`
     * (override map wins). Unclassifiable items → Hybrid.
     */
    storeItemGroup(it: ItemDef | null | undefined): StoreItemGroup {
      if (!it || !it.id)
        return "hybrid";

      const over = STORE_ITEM_GROUP_OVERRIDES[it.id];
      if (over)
        return over;

      const s = it.stats || {};
      const apSide = !!(s.ap || s.mana);
      const adAs = !!(s.ad || s.as);
      const adFamily = !!(s.ad || s.as || s.crit);
      const tankSide = !!(s.armor || s.mr || s.hp);

      // Both AP/mana and AD/AS → Hybrid (Rageblade, Gunblade, Shojin, …).
      return (apSide && adAs)
        ? "hybrid"
        : (apSide && !adFamily)
        ? "ap"
        : (adFamily && !apSide)
        ? "ad"
        : (tankSide && !apSide && !adFamily)
        ? "tank"
        : "hybrid";
    }

    /** Partition finished store items into labeled groups; preserves `items` order within each. */
    groupStoreItems(items: ItemDef[]): Record<StoreItemGroup, ItemDef[]> {
      const out: Record<StoreItemGroup, ItemDef[]> = { ap: [], ad: [], hybrid: [], tank: [] };
      (items || []).forEach((it) => {
        if (!it)
          return;

        out[coachView.storeItemGroup(it)].push(it);
      });
      return out;
    }

    /**
     * Tracked advance width of a unit name in em (Segoe UI 700), including fit slack.
     * Divisor for the portrait overlay's font-size. Letter-spacing must stay -0.03em
     * in `.unit-grid .chip .ghost > .name` — that tracking is baked in here.
     */
    portraitNameEm(name: string): string {
      const tracking = -0.03;
      const slack = 1.04;
      const raw = String(name || "");
      let em = 0;
      for (let i = 0; i < raw.length; i++) em += coachView.glyphAdvanceEm(raw.charAt(i));
      if (raw.length > 1)
        em += tracking * (raw.length - 1);

      em *= slack;
      if (em < VIEW_PORTRAIT_EM_MIN)
        em = VIEW_PORTRAIT_EM_MIN;

      return em.toFixed(3);
    }

    /** Advance width of one character in em (Segoe UI 700). Unknown chars use the widest glyph (W). */
    glyphAdvanceEm(ch: string): number {
      const adv: { [ch: string]: number } = {
        " ": 0.2759, "'": 0.293,
        A: 0.7031, B: 0.6411, C: 0.624, D: 0.7373, E: 0.5322, F: 0.52, G: 0.7109,
        H: 0.7661, I: 0.3169, J: 0.4453, K: 0.6489, L: 0.5112, M: 0.957, N: 0.79,
        O: 0.7583, P: 0.6143, Q: 0.7583, R: 0.6528, S: 0.5605, T: 0.5859, U: 0.7231,
        V: 0.667, W: VIEW_GLYPH_W_FALLBACK, X: 0.6553, Y: 0.6069, Z: 0.6069,
        a: 0.5381, b: 0.6201, c: 0.48, d: 0.6191, e: 0.541, f: 0.3833, g: 0.6191,
        h: 0.6021, i: 0.2842, j: 0.2842, k: 0.5591, l: 0.2842, m: 0.916, n: 0.605,
        o: 0.6113, p: 0.6201, q: 0.6191, r: 0.3979, s: 0.4399, t: 0.3892, u: 0.605,
        v: 0.542, w: 0.7974, x: 0.5522, y: 0.5381, z: 0.479
      };
      const w = adv[ch];
      // Widest measured glyph (W) so an unknown character cannot spill past the portrait.
      return w != null
        ? w
        : VIEW_GLYPH_W_FALLBACK;
    }

    /** First character of the unit's display name, as shown over its board hex (all strategies). */
    hexLetterOf(u: UnitDef): string {
      return (Array.from(u.name || "")[0] || "").toUpperCase();
    }

    /**
     * Board hex letter colour = how the unit's Units-section card background looks:
     * the same unitBg(u) rgba, flattened over the card backdrop so the glyph is opaque.
     */
    hexLetterColor(u: UnitDef): string {
      const m = VIEW_RGBA_RE.exec(unitBg(u));
      if (!m)
        return unitBg(u);

      const a = parseFloat(m[4]);
      const ch = [1, 2, 3].map((i) => Math.round(
        parseInt(m[i], 10) * a + VIEW_CARD_BACKDROP_RGB[i - 1] * (1 - a)
      ));
      return `rgb(${  ch.join(",")  })`;
    }

    /**
     * Largest first-letter font size, in cqw of the hex portrait box (`boxPx` square),
     * whose glyph box stays inside the pointy-top hex of circumradius `hexR`.
     * Glyph half-width = advance/2 (Segoe UI 700, from glyphAdvanceEm);
     * half-height 0.38em (cap height 0.7em plus slack for the baseline offset).
     * A centered rectangle (w, h) fits iff w <= a and w <= sqrt(3) * (r - h), a = r * sqrt(3) / 2.
     */
    hexLetterCqw(letter: string, boxPx: number, hexR: number): string {
      const adv = coachView.glyphAdvanceEm(letter);
      const capHalf = VIEW_HEX_CAP_HALF;
      const byWidth = (hexR * Math.sqrt(3)) / adv;
      const byTaper = (Math.sqrt(3) * hexR) / (VIEW_HALF * adv + capHalf * Math.sqrt(3));
      const px = Math.min(byWidth, byTaper);
      return ((px / boxPx) * VIEW_PCT).toFixed(2);
    }

    sprite(kind: keyof SpriteSheets, index: number, size: number, alt: string, fluid?: boolean): string {
      const sh = SHEETS[kind];
      const c = index % sh.cols;
      const r = Math.floor(index / sh.cols);
      const rad = Math.max(2, Math.round(size * VIEW_SPRITE_RADIUS_FRAC));
      let sizeCss;
      let sheetCss;

      if (fluid) {
        // Percentage sheet math so the portrait can stretch with the unit chip.
        const posX = sh.cols <= 1
          ? "0%"
          : `${((c / (sh.cols - 1)) * VIEW_PCT).toFixed(4)  }%`;
        const posY = sh.rows <= 1
          ? "0%"
          : `${((r / (sh.rows - 1)) * VIEW_PCT).toFixed(4)  }%`;
        sizeCss = "width:100%;height:auto;aspect-ratio:1;min-width:0;min-height:0;";
        sheetCss = `background-size:${  sh.cols * VIEW_PCT  }% ${  sh.rows * VIEW_PCT  }%;` +
          `background-position:${  posX  } ${  posY}`;
      } else {
        sizeCss = `width:${  size  }px;height:${  size  }px;min-width:${  size  }px;min-height:${  size  }px;`;
        sheetCss = `background-size:${  sh.cols * size  }px ${  sh.rows * size  }px;` +
          `background-position:${  -c * size  }px ${  -r * size  }px`;
      }

      return `<span class="sprite" role="img" aria-label="${  coachView.esc(alt)  }" style="${ 
        sizeCss 
        }border-radius:${  rad  }px;background-image:url('${  sh.src  }');background-repeat:no-repeat;${ 
        sheetCss 
        }"></span>`;
    }

    unitIcon(index: number, size: number, alt: string, fluid?: boolean): string { return coachView.sprite("unit", index, size, alt, fluid); }

    /** Portrait for a unit — monogram chip when fallback (no set sheet yet). */
    unitPortrait(u: UnitDef | null | undefined, size: number, fluid?: boolean): string {
      if (!u)
        return "";

      if (u.fallback) {
        const letter = coachView.esc((u.name || "?").charAt(0).toUpperCase());
        const rad = Math.max(2, Math.round(size * VIEW_SPRITE_RADIUS_FRAC));
        const colors = activeTraitColors();
        const trait = (u.traits || []).filter((t) => colors[t])[0] || "";
        const accent = colors[trait] || "#8c9096";
        // Fluid: omit fixed font-size — CSS scales letter with the chip (.unit-grid .ghost).
        const sizeCss = fluid
          ? "width:100%;height:auto;aspect-ratio:1;min-width:0;min-height:0;"
          : `width:${  size  }px;height:${  size  }px;min-width:${  size  }px;min-height:${  size  }px;`;
        const fontCss = fluid
          ? ""
          : `font-size:${  Math.max(10, Math.round(size * VIEW_MONO_FONT_FRAC))  }px;`;
        return `<span class="unit-mono" role="img" aria-label="${  coachView.esc(u.name)  }" style="${ 
          sizeCss 
          }border-radius:${  rad  }px;${  fontCss  }--unit-border:${  accent  }">${  letter  }</span>`;
      }

      return coachView.unitIcon(u.sprite, size, u.name, fluid);
    }

    /** Classify action copy into ACTIONS / ORDER / STRATEGY callouts. */
    actionSection(text: string): "strategy" | "actions" | "order" {
      const t = String(text || "").replace(/^\s+/, "");
      // ORDER: numbered unlock / level sequence (Set 19); renders above STRATEGY.
      return (/^ORDER:/i.test(t))
        ? "order"
        : (/^STRATEGY:/i.test(t))
        ? "strategy"
        : (/^Preferred components\b/i.test(t))
        ? "strategy"
        : (/^Do not (buy XP|push)\b/i.test(t))
        ? "strategy"
        : (/^(SAVE|STAY|KEEP|HOLD|PIVOT|PLAY|BUILD)\b/.test(t))
        ? "strategy"
        : (/^Need\b/.test(t))
        ? "strategy"
        : (/Eclipse is already on/.test(t))
        ? "strategy"
        : (/Spend all gold/.test(t) && !/^ROLL\b/.test(t) && !/Under \d+ HP/.test(t))
        ? "strategy"
        : "actions";
    }

    hideableTipPatterns(): { order: RegExp[]; actions: RegExp[] } {
      const strat = activeStrategy();
      const order = (strat && strat.hideableOrderPatterns) || [];
      const actions = (strat && strat.hideableActionPatterns) || [];
      return {
        order: order.map((p) => new RegExp(p, "i")),
        actions: actions.map((p) => new RegExp(p, "i"))
      };
    }

    /** True when optional ORDER/ACTIONS tips are hidden (display-only). */
    optionalOrderStepsHidden(): boolean {
      const st = typeof coachApp !== "undefined" && coachApp
        ? coachApp.st
        : null;
      return !!(st && st.hideOptionalOrderSteps);
    }

    /** Display-only tip matched by the active strategy hideable patterns. */
    isHideableOptionalTip(text: string): boolean {
      const t = String(text || "");
      const patterns = coachView.hideableTipPatterns();
      const section = coachView.actionSection(t);

      return (section === "order")
        ? patterns
          .order
          .some((re) => re.test(t))
        : (section === "actions")
        ? patterns
          .actions
          .some((re) => re.test(t))
        : false;
    }

    /**
     * Display-only filter: drops strategy hideable ORDER/ACTIONS lines when toggled off.
     * Both page() and movesInDisplayOrder() filter through here so data-i indices stay aligned.
     */
    visibleActions(actions: SuggestedAction[]): SuggestedAction[] {
      const list = actions || [];
      return (!coachView.optionalOrderStepsHidden())
        ? list
        : list.filter((a) => !coachView.isHideableOptionalTip(a.text));
    }

    /** True when a hideable ORDER step is present (for optional restore UI). */
    hasHideableOrderStep(actions: SuggestedAction[]): boolean {
      const patterns = coachView
        .hideableTipPatterns()
        .order;
      return (actions || []).some((a) => {
        const t = String(a.text || "");
        return coachView.actionSection(t) === "order" && patterns.some((re) => re.test(t));
      });
    }

    /** Move payloads in the same order page() assigns data-i indices. */
    movesInDisplayOrder(rawActions: SuggestedAction[]): MoveAction[] {
      const actions = coachView.visibleActions(rawActions);
      const actionItems = (actions || []).filter((a) => coachView.actionSection(a.text) === "actions");
      const orderItems = (actions || []).filter((a) => coachView.actionSection(a.text) === "order");
      const strategyItems = (actions || []).filter((a) => coachView.actionSection(a.text) === "strategy");
      const out: MoveAction[] = [];
      actionItems
        .concat(orderItems, strategyItems)
        .forEach((a) => {
        if (a.move)
          out.push(a.move);
      });
      return out;
    }

    compIcon(index: number, size: number, alt: string, fluid?: boolean): string { return coachView.sprite("comp", index, size, alt, fluid); }

    itemIcon(index: number, size: number, alt: string, fluid?: boolean): string { return coachView.sprite("item", index, size, alt, fluid); }

    compMark(c: CompDef | null | undefined, size: number, fluid?: boolean): string {
      if (!c)
        return "";

      if (c.sprite != null)
        return coachView.compIcon(c.sprite, size, c.name, fluid);

      const sizeCss = fluid
        ? "width:100%;height:auto;aspect-ratio:1;min-width:0;min-height:0;"
        : `width:${  size  }px;height:${  size  }px;`;
      return `<span class="comp-mark" style="${  sizeCss  }font-size:${  Math.max(8, Math.round(size * VIEW_COMP_MARK_FRAC))  }px" title="${  coachView.esc(c.full || c.name)  }">${ 
        coachView.esc(c.mark || String(c.name)
          .slice(0, 3)
          .toUpperCase())  }</span>`;
    }

    emblemMark(it: ItemDef, size: number, fluid?: boolean): string {
      // Trait initials — avoid looking like a duplicate of the component row.
      const bits = String(it.trait || it.short || "?")
        .split(/\s+/)
        .filter(Boolean);
      const letters = bits
        .map((w) => w.charAt(0))
        .join("")
        .slice(0, 2)
        .toUpperCase() || "?";
      const sizeCss = fluid
        ? "width:100%;height:auto;aspect-ratio:1;min-width:0;min-height:0;"
        : `width:${  size  }px;height:${  size  }px;`;
      return `<span class="emblem-mark" style="${  sizeCss  }font-size:${  Math.max(9, Math.round(size * VIEW_EMBLEM_MARK_FRAC))  }px" title="${  coachView.esc(it.short)  }">${ 
        coachView.esc(letters)  }</span>`;
    }

    heldIcon(eq: Equip, size: number, fluid?: boolean): string {

      if (eq.kind === "item") {
        const it = ITEM[eq.id];
        return (!it)
          ? ""
          : (it.sprite == null)
          ? coachView.emblemMark(it, size, fluid)
          : coachView.itemIcon(it.sprite, size, it.short, fluid);
      }

      const c = COMPS.find((x) => x.id === eq.id);
      return coachView.compMark(c, size, fluid);
    }

    ACTION_VERBS: Record<string, number> = {
      SAVE: 1, KEEP: 1, HOLD: 1, BUY: 1, ROLL: 1, PLACE: 1, MOVE: 1, SWAP: 1,
      COMBINE: 1, CRAFT: 1, BENCH: 1, REMOVE: 1, BUILD: 1, LEVEL: 1,
      PIVOT: 1, PLAY: 1, STAY: 1, RANDOMIZE: 1, REFORGE: 1, STRATEGY: 1
    };

    unitOwnClass(id: string): string {
      return (!coachApp
        .st
        .stars || !Object
        .prototype
        .hasOwnProperty
        .call(coachApp
        .st
        .stars, id))
        ? ""
        : coachApp.st.stars[id] > 0
        ? "own"
        : "miss";
    }

    // Tint names in a "Play A, B, and C" list. Leave PIVOT, Play, and "and" alone.

    markPlayList(tokens: LexToken[], leadingPlay: boolean): void {
      const consider = function(start: number): number {
        const idxs: number[] = [];
        let joined = false;
        let j = start;
        for (; j < tokens.length; j++) {
          const tok = tokens[j];

          if (tok.kind === "unit") { idxs.push(j); continue; }

          if (tok.kind !== "text")
            break;

          const glue = tok.text;

          if (/^[\s,]*$/.test(glue)) {
            if (glue.indexOf(",") >= 0)
              joined = true;

            continue;
          }

          if (/^[\s,]*and[\s,]*$/i.test(glue)) { joined = true; continue; }

          break;
        }

        if (idxs.length >= 2 && joined) {
          for (let k = 0; k < idxs.length; k++) tokens[idxs[k]].playList = true;
        }

        return j;
      }
      let i = 0;
      if (leadingPlay)
        i = consider(0);

      for (; i < tokens.length; i++) {
        const tok = tokens[i];
        if (tok.kind === "text" && /(?:^|[^\w])Play\s*$/i.test(tok.text))
          i = consider(i + 1) - 1;
      }
    }

    richLine(text: string, size: number | null | undefined, leadingPlay?: boolean, iconsOnly?: boolean, compIconsOnly?: boolean, unitOwnership?: boolean): string {
      const icon = size == null
        ? VIEW_RICH_ICON
        : size;
      const tokens = lex(text);
      coachView.markPlayList(tokens, !!leadingPlay);
      const html = tokens
        .map((tok) => {
        if (tok.kind === "text")
          return `<span class="rl-text">${  coachView.esc(tok.text)  }</span>`;

        if (tok.kind === "unit") {
          const u = UNIT[tok.id];
          const unitShown = tok.label || u.name;
          // Opt-in (strategy.orderSlamUnitOwnership, Slam sub-lines only): green/red by live ownership
          // (stars > 0, same as strategy owns()) with a non-color title/aria-label cue.

          if (unitOwnership) {
            const owned = ((coachApp
              .st
              .stars || {})[tok.id] || 0) > 0;
            const tip = coachView.esc(`${unitShown} \u2014 ${owned
              ? "owned"
              : "not owned"}`);
            return `<span class="tok"><strong class="${owned
              ? "own"
              : "miss"}" title="${tip}" aria-label="${tip}">${coachView.esc(unitShown)}</strong></span>`;
          }

          const own = tok.playList
            ? coachView.unitOwnClass(tok.id)
            : "";
          return `<span class="tok"><strong${  own
            ? ` class="${  own  }"`
            : ""  }>${  coachView.esc(unitShown)  }</strong></span>`;
        }

        // ORDER steps: item and component references are icons only (tooltip keeps the name).
        if (iconsOnly && (tok.kind === "item" || tok.kind === "comp"))
          return coachView.entityIconOnly({ kind: tok.kind, id: tok.id, label: tok.label }, icon);

        // Opt-in (strategy.actionCompIconsOnly): ACTIONS lines show components as icons only; items keep names.
        if (compIconsOnly && tok.kind === "comp")
          return coachView.entityIconOnly({ kind: "comp", id: tok.id, label: tok.label }, icon);

        if (tok.kind === "item") {
          const it = ITEM[tok.id];
          const itemShown = tok.label || it.name;
          const mark = it.sprite == null
            ? coachView.emblemMark(it, icon)
            : coachView.itemIcon(it.sprite, icon, itemShown);
          return `<span class="tok">${  mark  }<strong>${  coachView.esc(itemShown)  }</strong></span>`;
        }

        const c = COMPS.find((x) => x.id === tok.id);
        const compShown = tok.label || c.full || c.name;
        return `<span class="tok">${  coachView.compIcon(c.sprite, icon, compShown)  }<strong>${  coachView.esc(compShown)  }</strong></span>`;
      })
        .join("");
      return `<span class="richline">${  html  }</span>`;
    }

    /** Icon-only mark for a lexed comp/item (tooltip keeps the name). */

    entityIconOnly(tok: { kind: "comp" | "item"; id: string; label: string }, size: number): string {

      if (tok.kind === "item") {
        const it = ITEM[tok.id];
        if (!it)
          return "";

        const tip = tok.label || it.name;
        const m = it.sprite == null
          ? coachView.emblemMark(it, size)
          : coachView.itemIcon(it.sprite, size, tip);
        return `<span class="tok" title="${  coachView.esc(tip)  }">${  m  }</span>`;
      }

      const c = COMPS.find((x) => x.id === tok.id);
      if (!c)
        return "";

      const tip = tok.label || c.full || c.name;
      return `<span class="tok" title="${  coachView.esc(tip)  }">${  coachView.compIcon(c.sprite, size, tip)  }</span>`;
    }

    /** HOLD "comp + comp → item" (or "comp and comp for item"): icons only, no names. */

    holdRecipeIcons(rest: string, size: number | null | undefined): string | null {
      const icon = size == null
        ? VIEW_RICH_ICON
        : size;
      const ents: Array<{ kind: "comp" | "item"; id: string; label: string }> = [];
      lex(rest).forEach((t) => {
        if (t.kind === "comp" || t.kind === "item")
          ents.push({ kind: t.kind, id: t.id, label: t.label });
      });
      return (ents.length !== 3)
        ? null
        : (ents[0].kind !== "comp" || ents[1].kind !== "comp" || ents[2].kind !== "item")
        ? null
        : `${coachView.entityIconOnly(ents[0], icon)  }<span class="rl-text">+</span>${  coachView.entityIconOnly(ents[1], icon) 
        }<span class="rl-text"> \u2192 </span>${  coachView.entityIconOnly(ents[2], icon)}`;
    }

    /** Need "Complete: comps; Pick: comps": icons only after labels. */

    needPairIcons(rest: string, size: number | null | undefined): string | null {
      const icon = size == null
        ? VIEW_RICH_ICON
        : size;
      const m = /^Complete:\s*([^;]+?)(?:;\s*Pick:\s*(.+))?$/i.exec(String(rest || "").trim());
      if (!m)
        return null;

      const compsOf = function(chunk: string): Array<{ kind: "comp" | "item"; id: string; label: string }> {
        const out: Array<{ kind: "comp" | "item"; id: string; label: string }> = [];
        lex(chunk).forEach((t) => {
          if (t.kind === "comp")
            out.push({ kind: t.kind, id: t.id, label: t.label });
        });
        return out;
      }
      const held = compsOf(m[1]);
      if (!held.length)
        return null;

      let html = `<span class="rl-text">Complete: </span>${ 
        held
          .map((t) => coachView.entityIconOnly(t, icon))
          .join('<span class="rl-text">+</span>')}`;
      const picks = m[2]
        ? compsOf(m[2])
        : [];

      if (picks.length) {
        html += `<span class="rl-text">; Pick: </span>${ 
          picks
            .map((t) => coachView.entityIconOnly(t, icon))
            .join('<span class="rl-text"> \u2192 </span>')}`;
      }

      return html;
    }

    /**
     * "Preferred components: id → id → …" (or full names): label + icons only.
     * Renders as "Preferred components — [icons]" (left = most valuable). No STRATEGY verb.
     */

    preferredComponentsIcons(text: string, size: number | null | undefined): string | null {
      const icon = size == null
        ? VIEW_RICH_ICON
        : size;
      const raw = String(text || "")
        .trim()
        .replace(/^\s*STRATEGY:\s*/i, "");
      if (/^Any component — builds are covered$/i.test(raw))
        return `<span class="rl-text">Any component — builds are covered</span>`;

      const m = /^Preferred components:\s*(.+)$/i.exec(raw);
      if (!m)
        return null;

      const comps: Array<{ kind: "comp" | "item"; id: string; label: string }> = [];
      String(m[1])
        .split(/\s*(?:\u2192|->)\s*/)
        .forEach((part) => {
        const token = String(part || "").trim();
        if (!token)
          return;

        const c = COMPS.find((x) => x.id === token || x.full === token || x.name === token);
        if (!c)
          return;

        comps.push({ kind: "comp", id: c.id, label: c.full || c.name });
      });
      return (!comps.length)
        ? null
        : `<span class="rl-text">Preferred components</span><span class="rl-text"> \u2014 </span>${ 
        comps
          .map((t) => coachView.entityIconOnly(t, icon))
          .join("")}`;
    }

    /** BUILD "item, item, and item for Unit": completed-item icons only; keep unit names. */

    buildListIcons(rest: string, size: number | null | undefined): string | null {
      const icon = size == null
        ? VIEW_RICH_ICON
        : size;
      const tokens = lex(rest);
      let sawItem = false;
      const html = tokens
        .map((tok) => {

        if (tok.kind === "text") {
          const glue = tok.text;
          // Drop list punctuation between icons (.tok margin already spaces them).
          return (/^[\s,]*$/.test(glue) || /^[\s,]*and[\s,]*$/i.test(glue))
            ? ""
            : `<span class="rl-text">${  coachView.esc(glue)  }</span>`;
        }

        if (tok.kind === "item") {
          sawItem = true;
          return coachView.entityIconOnly({ kind: "item", id: tok.id, label: tok.label }, icon);
        }

        if (tok.kind === "comp") {
          sawItem = true;
          return coachView.entityIconOnly({ kind: "comp", id: tok.id, label: tok.label }, icon);
        }

        const u = UNIT[tok.id];
        if (!u)
          return "";

        const unitShown = tok.label || u.name;
        return `<span class="tok"><strong>${  coachView.esc(unitShown)  }</strong></span>`;
      })
        .join("");
      return sawItem
        ? html
        : null;
    }

    actionRichLine(text: string, size: number | null | undefined, why: string | null | undefined, compIconsOnly?: boolean): string {
      const s = String(text || "");
      let whyHtml = "";
      const whyText = String(why || "").trim();

      if (whyText) {
        // Avoid doubling if text already ends with the same parenthetical.
        const already = new RegExp(`\\(\\s*${  whyText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")  }\\s*\\)\\s*$`);
        if (!already.test(s))
          whyHtml = `<span class="rl-why"> (${  coachView.esc(whyText)  })</span>`;
      }

      if (/^<strong[\s>]/i.test(s))
        return coachView.richLine(s, size, false, false, compIconsOnly) + whyHtml;

      // Preferred components tip: no STRATEGY verb — "Preferred components — [icons]".
      const preferredLine = coachView.preferredComponentsIcons(s, size);

      if (preferredLine) {
        return `<span class="richline">${  preferredLine  }${whyHtml  }</span>`;
      }

      const i = s.search(/\s/);
      const first = i < 0
        ? s
        : s.slice(0, i);
      const rest = i < 0
        ? ""
        : s
          .slice(i)
          .replace(/^\s+/, "");
      const m = first.match(/^([A-Za-z]+)([.,:;!?]*)$/);
      if (!m)
        return coachView.richLine(s, size, false, false, compIconsOnly) + whyHtml;

      const key = m[1].toUpperCase();
      const shown = coachView.ACTION_VERBS[key]
        ? key
        : m[1];
      const head = `<strong>${  coachView.esc(shown)  }${coachView.esc(m[2])  }</strong>`;
      if (!rest)
        return `<span class="richline">${  head  }${whyHtml  }</span>`;

      if (key === "HOLD") {
        const recipe = coachView.holdRecipeIcons(rest, size);

        if (recipe) {
          return `<span class="richline">${  head  }<span class="rl-text"> \u2014 </span>${  recipe  }${whyHtml  }</span>`;
        }

      }

      if (key === "NEED") {
        const need = coachView.needPairIcons(rest, size);

        if (need) {
          return `<span class="richline">${  head  }<span class="rl-text"> \u2014 </span>${  need  }${whyHtml  }</span>`;
        }

      }

      if (key === "BUILD") {
        const build = coachView.buildListIcons(rest, size);

        if (build) {
          return `<span class="richline">${  head  }<span class="rl-text"> \u2014 </span>${  build  }${whyHtml  }</span>`;
        }

      }

      const body = coachView
        .richLine(rest, size, key === "PLAY", false, compIconsOnly)
        .replace(/^<span class="richline">/, "")
        .replace(/<\/span>$/, "");
      // Wrap separator in .rl-text so flex doesn't discard the spaces around the emdash.
      return `<span class="richline">${  head  }<span class="rl-text"> \u2014 </span>${  body  }${whyHtml  }</span>`;
    }

    actionLabel(a: SuggestedAction | null | undefined): string {
      const t = String((a && a.text) || "");
      const w = String((a && a.why) || "").trim();
      return (!w)
        ? t
        : (t.indexOf(`(${  w  })`) >= 0)
        ? t
        : `${t  } (${  w  })`;
    }

    setSelect(): string {
      const current = coachApp
        .st
        .set || "";
      const opts = allSets()
        .map((s) => {
        const on = s.id === current;
        const label = String(s.number != null
          ? s.number
          : (s
            .id
            .match(/\d+/) || [s.id])[0]);
        return `<option value="${  coachView.esc(s.id)  }"${  on
          ? " selected"
          : ""  }>${  coachView.esc(label)  }</option>`;
      })
        .join("");
      return `<select class="set-select" data-act="set" aria-label="Set">${  opts  }</select>`;
    }

    strategySelect(): string {
      const setId = coachApp
        .st
        .set || "";
      const disabled = !setId;
      const list = strategiesForSet(setId);
      const currentId = coachApp
        .st
        .strategy || "";
      const opts = list
        .map((s) => {
        const on = s.id === currentId;
        return `<option value="${  coachView.esc(s.id)  }"${  on
          ? " selected"
          : ""  }>${  coachView.esc(s.name)  }</option>`;
      })
        .join("");
      return `<select class="strategy-select"${  disabled
        ? " disabled"
        : "" 
        } data-act="strategy" aria-label="Strategy">${  opts  }</select>`;
    }

    hexGeom(): HexGeom {
      const R = VIEW_HEX_R, Wd = Math.sqrt(3) * R, OX = VIEW_HEX_OX, OY = VIEW_HEX_OY, cols = VIEW_HEX_COLS, rows = VIEW_HEX_ROWS;
      return {
        R: R, Wd: Wd, OX: OX, OY: OY, cols: cols, rows: rows,
        SW: OX * 2 + Wd * (cols + VIEW_HALF),
        SH: OY + 2 * R + (rows - 1) * VIEW_HEX_ROW_GAP * R + VIEW_HEX_PAD,
        ctr: (r: number, c: number): PosCoord => (
          [OX + Wd / 2 + c * Wd + (r % 2
            ? Wd / 2
            : 0), OY + R + r * VIEW_HEX_ROW_GAP * R]
        ),
        hex: (x: number, y: number, rad: number): string => {
          const pts: string[] = [];
          for (let i = 0; i < 6; i++) {
            const a = ((VIEW_HEX_DEG * i - VIEW_HEX_DEG_OFFSET) * Math.PI) / VIEW_HEX_DEG_CIRCLE;
            pts.push(`${x + rad * Math.cos(a)  },${  y + rad * Math.sin(a)}`);
          }
          return pts.join(" ");
        }
      };
    }

    renderHexBoard(placed: PlacedUnit[], bad: Record<string, boolean>): string {
      const g = coachView.hexGeom();
      const at: Record<string, PlacedUnit | undefined> = {};
      placed.forEach((p) => { at[p.pos.join(",")] = p; });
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
      let cells = "";
      for (let r = 0; r < g.rows; r++) {
        for (let c = 0; c < g.cols; c++) {
          const xy = g.ctr(r, c), x = xy[0], y = xy[1];
          const key = `${r  },${  c}`;
          const p = at[key];
          const u = p
            ? UNIT[p.id]
            : undefined;
          const isSel = selKey === key || moveKey === key;
          const isOver = overKey === key;
          const isDrag = dragKey === key;
          const isBad = !!(p && bad[p.id]);
          const starLv = p
            ? Math.min(3, Math.max(1, p.stars || 1))
            : 0;
          const starCol = starLv === 3
            ? "var(--star-gold)"
            : starLv === 2
              ? "var(--star-silver)"
              : "var(--star-bronze)";
          const ringCol = isOver || isSel
            ? "var(--border-focus)"
            : isBad
              ? "#e8942a"
              : "none";
          const size = 2 * g.R - 8;
          const clip = p
            ? `h${  p.id}`
            : "";
          const title = p && u
            ? u.name
            : `Empty hex, row ${  r + 1  } col ${  c + 1}`;
          let inner = "";

          if (p && u) {
            // Every strategy: first letter of the unit name, coloured like its Units card.
            // (Monogram/fallback portraits hide their own glyph in CSS so the letter is not doubled.)
            const first = coachView.hexLetterOf(u);
            const letterOn = first !== "";
            const letterHtml = letterOn
              ? `<span class="hex-letter" aria-hidden="true" style="--letter-cqw:${  coachView.hexLetterCqw(first, size, g.R - VIEW_HEX_LETTER_INSET)  };--letter-bg:${  unitBg(u)  };--letter-fg:${  coachView.hexLetterColor(u)  }">${  coachView.esc(first)  }</span>`
              : "";
            inner =
              `<defs><clipPath id="${  coachView.esc(clip)  }"><polygon points="${  g.hex(x, y, g.R - 6)  }" /></clipPath></defs>` +
              `<g clip-path="url(#${  coachView.esc(clip)  })">` +
              `<foreignObject x="${  x - g.R + 4  }" y="${  y - g.R + 4  }" width="${  size  }" height="${  size  }">` +
              `<div xmlns="http://www.w3.org/1999/xhtml" class="hex-portrait${  letterOn
                ? " hex-portrait--letter"
                : ""  }" data-hex="${  key  }" style="width:${  size  }px;height:${  size  }px">${ 
              coachView.unitPortrait(u, size) 
              }${  letterHtml  }</div></foreignObject></g>` +
              `<polygon points="${  g.hex(x, y, g.R - 5)  }" fill="none" stroke="${  starCol  }" stroke-width="2.5" />`;
          }

          cells +=
            `<g data-hex="${  key  }" data-r="${  r  }" data-c="${  c  }" style="cursor:${  p
              ? "grab"
              : "pointer"  };opacity:${  isDrag
              ? "0.55"
              : "1"  }">` +
            `<polygon points="${  g.hex(x, y, g.R - 2)  }" fill="${  isSel || isOver
              ? "var(--fill-accent-subtle)"
              : "var(--bg-subtle)"  }" stroke="var(--border-default)" stroke-width="1.5" />${ 
            inner 
            }<polygon points="${  g.hex(x, y, g.R - 2)  }" fill="transparent" stroke="${  ringCol  }" stroke-width="${  isSel || isOver || isBad
              ? 2
              : 0  }"><title>${  coachView.esc(title)  }</title></polygon>` +
            `</g>`;
        }
      }
      return `<div class="hex-wrap"><svg id="hex-board" viewBox="0 0 ${  g.SW  } ${  g.SH  }" width="100%" role="img" aria-label="Board positions. Drag a unit to move it, or click a hex to place, replace, or move. Unit names are on hover.">${ 
        cells  }</svg></div>`;
    }

    /** True when the active strategy implements optional rankAugments(). */
    strategyRanksAugments(strat?: StrategyDef | null): boolean {
      return !!(strat && typeof strat.rankAugments === "function");
    }

    /** Resolve strategy.rankAugments ids against the active set catalog. */
    rankedAugmentsList(st: CoachState): AugmentDef[] {
      const strat = activeStrategy();
      if (!coachView.strategyRanksAugments(strat))
        return [];

      const ids = strat!.rankAugments!(st) || [];
      const catalog = ((activeSet() && activeSet()!.augments) || []).slice();
      const byId: Record<string, AugmentDef> = {};
      catalog.forEach((a) => {
        if (a && a.id)
          byId[a.id] = a;
      });
      const out: AugmentDef[] = [];
      ids.forEach((id) => {
        const row = byId[id];
        if (row)
          out.push(row);
      });
      return out;
    }

    renderAugments(): string {
      const ranked = coachView.rankedAugmentsList(coachApp.st);
      const tiers: { id: string; label: string; cls: string }[] = [
        { id: "silver", label: "SILVER", cls: "augment-col--silver" },
        { id: "gold", label: "GOLD", cls: "augment-col--gold" },
        { id: "prismatic", label: "PRISMATIC", cls: "augment-col--prismatic" }
      ];
      const cols = tiers
        .map((tier) => {
        const rows = ranked
          .filter((a) => String(a.tier || "").toLowerCase() === tier.id)
          .map((a, idx) => {
          return `<div class="augment-row">` +
            `<strong class="augment-n">${  idx + 1  }.</strong>` +
            `<div class="augment-body">` +
            `<div class="augment-name">${  coachView.esc(a.name)  }</div>` +
            `<div class="augment-desc">${  coachView.esc(a.description || "")  }</div>` +
            `</div></div>`;
        })
          .join("");
        return `<div class="augment-col ${  tier.cls  }">` +
          `<h3 class="augment-col-h">${  tier.label  }</h3>` +
          `<div class="augment-col-body">${  rows || '<div class="augment-empty">—</div>'  }</div>` +
          `</div>`;
      })
        .join("");
      return `<div class="augments-board">${  cols  }</div>`;
    }

    renderRanks(): string {
      let recIt: ItemDef | undefined;
      const rankOrder = (activeStrategy() && activeStrategy().rankOrder) || [];

      if (coachApp.recipe) {
        for (let i = 0; i < rankOrder.length && !recIt; i++) {
          const uu = UNIT[rankOrder[i]];
          for (let j = 0; j < uu
            .ranked
            .length; j++) {

            if (coachApp.recipe === `${uu.id  }-${  uu.ranked[j]}`) { recIt = ITEM[uu.ranked[j]]; break; }

          }
        }
      }

      const rec = recIt
        ? recipeOf(recIt)
        : null;
      const recA = rec
        ? COMPS.find((x) => x.id === rec.a)
        : null;
      const recB = rec
        ? COMPS.find((x) => x.id === rec.b)
        : null;
      const rows = rankOrder
        .map((id, idx) => {
        const u = UNIT[id];
        if (!u)
          return "";

        const cells = (u.ranked || [])
          .map((iid) => {
          const it = ITEM[iid];
          if (!it)
            return "";

          const key = `${u.id  }-${  iid}`;
          const open = coachApp.recipe === key;
          return `<button type="button" class="rank-item${  open
            ? " open"
            : ""  }" title="${  coachView.esc(it.short)  } recipe" aria-label="${  coachView.esc(it.short)  } recipe" aria-expanded="${  open  }" data-act="recipe" data-key="${  coachView.esc(key)  }">${ 
            coachView.itemIcon(it.sprite, VIEW_ICON_RANK, it.short)  }</button>`;
        })
          .join("");
        return `<div class="rank-grid"><strong>${  idx + 1  }.</strong>${  coachView.unitPortrait(u, VIEW_ICON_RANK) 
          }<span style="font-weight:700;color:var(--text-primary);font-size:13px;white-space:normal;overflow:visible;word-break:break-word">${  coachView.esc(u.name)  }</span>${  cells  }</div>`;
      })
        .join("");
      return `<div class="ranks" data-act="clear-recipe">` +
        `<div class="recipe-line" data-stop="1">` +
        `<span class="recipe-box${  recA
          ? " filled"
          : ""  }">${  recA
          ? coachView.compIcon(recA.sprite, VIEW_ICON_RECIPE, recA.name)
          : ""  }</span>` +
        `<span class="recipe-op">+</span>` +
        `<span class="recipe-box${  recB
          ? " filled"
          : ""  }">${  recB
          ? coachView.compIcon(recB.sprite, VIEW_ICON_RECIPE, recB.name)
          : ""  }</span>` +
        `<span class="recipe-op">=</span>` +
        `<span class="recipe-box${  recIt
          ? " filled"
          : ""  }">${  recIt
          ? coachView.itemIcon(recIt.sprite, VIEW_ICON_RECIPE, recIt.short)
          : ""  }</span>` +
        `</div>` +
        `<hr class="store-hr">` +
        `<div class="rank-grid" style="margin-bottom:2px"><div></div><div></div><div></div>${ 
        [1, 2, 3, 4, 5, 6]
          .map((n) => `<div class="rank-h">${  n  }</div>`)
          .join("") 
        }</div>${  rows  }</div>`;
    }

    /** Finished items of the active set grouped by the stats they grant (an item may appear in several groups). */
    itemEffectGroups(): Array<{ id: string; label: string; items: ItemDef[] }> {
      const items = activeStoreOrders()
        .items
        .map((id) => ITEM[id])
        .filter((it) => it && !it.emblem && it.role !== "SPECIAL" && it.a && it.b && it.sprite != null);
      return ITEM_EFFECT_ORDER
        .map((eff) => ({
        id: eff.id,
        label: eff.label,
        items: items.filter((it) => COMP_EFFECT[it.a as string] === eff.id || COMP_EFFECT[it.b as string] === eff.id)
      }))
        .filter((g) => g
          .items
          .length > 0);
    }

    /** ITEM EFFECTS modal: one row per stat, item icons only (names stay in the hover tooltip). */
    renderEffects(): string {
      const rows = coachView
        .itemEffectGroups()
        .map((g) => {
        const icons = g
          .items
          .map((it) => `<span class="effect-item" title="${  coachView.esc(it.name)  }" aria-label="${  coachView.esc(it.name)  }">${ 
            coachView.itemIcon(it.sprite, VIEW_ICON_RANK, it.name)  }</span>`)
          .join("");
        return `<div class="effect-row" data-effect="${  g.id  }"><div class="effect-label">${  coachView.esc(g.label)  }</div><div class="effect-items">${  icons  }</div></div>`;
      })
        .join("");
      return `<div class="effects">${  rows  }</div>`;
    }

    renderCraftGrid(): string {
      const axes = COMPS.map((c) => c.id);
      const heads = axes
        .map((c) => {
        const def = COMPS.find((x) => x.id === c);
        return `<div class="craft-head" data-col="${  c  }" title="${  coachView.esc(def.name)  }">${  coachView.compIcon(def.sprite, VIEW_ICON_CRAFT_HEAD, c)  }</div>`;
      })
        .join("");
      const body = axes
        .map((row) => {
        const def = COMPS.find((x) => x.id === row);
        const cells = axes
          .map((col) => {
          const it = pairItem(row, col);

          if (!it) {
            return `<div class="craft-cell empty" data-row="${  row  }" data-col="${  col  }"></div>`;
          }

          const role = it.role === "CARRY"
            ? "carry"
            : it.role === "TANK"
              ? "tank"
              : it.role === "SPECIAL"
                ? "special"
                : "emblem";
          return `<div class="craft-cell ${  role  }" data-row="${  row  }" data-col="${  col  }" title="${  coachView.esc(it.name)  }" aria-label="${  coachView.esc(it.name)  }">${ 
            coachView.itemIcon(it.sprite, VIEW_ICON_CRAFT, it.name)  }</div>`;
        })
          .join("");
        return `<div class="craft-side" data-row="${  row  }" title="${  coachView.esc(def.name)  }">${  coachView.compIcon(def.sprite, VIEW_ICON_CRAFT_HEAD, row)  }</div>${  cells}`;
      })
        .join("");
      return `<div class="craft-wrap"><div class="craft-grid" id="craft-grid"><div></div>${  heads  }${body  }</div></div>`;
    }

    page(placed: PlacedUnit[], focus: DecideResult, spots: PlacementNotes, actions: SuggestedAction[]): string {
      const tone = focus.action === "PIVOT"
        ? "warning"
        : focus.action === "ROLL" || focus.action === "LEVEL"
          ? "info"
          : "";
      const parts = coachApp
        .st
        .stage
        .split("-")
        .map((x) => parseInt(x, 10));
      const stageParts = { s: Number.isFinite(parts[0])
        ? parts[0]
        : 2, r: Number.isFinite(parts[1])
        ? parts[1]
        : 1 };
      const occupant = coachApp.pick
        ? placed.find((p) => p.pos[0] === coachApp.pick[0] && p.pos[1] === coachApp.pick[1])
        : undefined;

      const levelBtns = LEVELS
        .map((lv) => `<button type="button" class="seg${  coachApp
        .st
        .level === lv
        ? " on"
        : ""  }" aria-pressed="${  coachApp
          .st
          .level === lv  }" aria-label="Level ${  lv  }" data-act="level" data-v="${  lv  }">${  lv  }</button>`)
        .join("");
      const stageBtns = [2, 3, 4, 5, 6, 7]
        .map((s) => `<button type="button" class="seg${  stageParts.s === s
        ? " on"
        : ""  }" aria-pressed="${  stageParts.s === s  }" aria-label="Stage ${  s  }" data-act="stage-s" data-v="${  s  }">${  s  }</button>`)
        .join("");
      const roundBtns = [1, 2, 3, 4, 5, 6, 7]
        .map((r) => {
        const shape = r === 4
          ? " seg-circle seg-secondary"
          : r === 7
            ? " seg-diamond seg-secondary"
            : "";
        const label = r === 7
          ? `<span class="seg-label">${  r  }</span>`
          : String(r);
        return `<button type="button" class="seg${  shape  }${stageParts.r === r
          ? " on"
          : ""  }" aria-pressed="${  stageParts.r === r  }" aria-label="Round ${  r  }" data-act="stage-r" data-v="${  r  }">${  label  }</button>`;
      })
        .join("");
      const playerBtns = PLAYERS
        .map((n) => {
        const lp = Number(n) <= 4
          ? " player-win"
          : " player-lose";
        return `<button type="button" class="seg${  lp  }${  coachApp
          .st
          .players === n
          ? " on"
          : ""  }" aria-pressed="${  coachApp
            .st
            .players === n  }" aria-label="${  n  } players" data-act="players" data-v="${  n  }">${  n  }</button>`;
      })
        .join("");

      const stepper = function(label: string, key: StatKey, min: number, max: number | null, opts?: StepperOpts): string {
        opts = opts || {};
        const stepBtn = function(delta: number, text: string, cls?: string): string {
          const word = delta < 0
            ? "Decrease"
            : "Increase";
          const by = Math.abs(delta) === 1
            ? ""
            : ` by ${  Math.abs(delta)}`;
          // ±1 stays square icon-btn; any other delta is a compact chip (step-5 / step-10).
          // XP +2/+4 must use step-5 so typography matches GOLD/HP ±5/±10 chips.
          const abs = Math.abs(delta);
          const autoCls = abs === 10
            ? "step-10"
            : abs !== 1
              ? "step-5"
              : "";
          return `<button type="button" class="icon-btn${  cls
            ? ` ${  cls}`
            : autoCls
              ? ` ${  autoCls}`
              : ""  }" aria-label="${  word  } ${  label  }${by  }" data-act="stat-delta" data-key="${  key  }" data-d="${  delta  }" data-min="${  min  }"${  max != null
            ? ` data-max="${  max  }"`
            : ""  }>${  text  }</button>`;
        }
        const resetText = opts.resetLabel != null
          ? opts.resetLabel
          : "0";
        const left = opts.reset
          ? `<button type="button" class="icon-btn accent${  String(resetText).length > 1
            ? " step-10"
            : ""  }" aria-label="Reset ${  label  } to 0" data-act="stat-set" data-key="${  key  }" data-v="0" data-min="${  min  }"${  max != null
            ? ` data-max="${  max  }"`
            : ""  }>${  resetText  }</button>`
          : stepBtn(-VIEW_STEP_LARGE, "−10");
        const minus5 = opts.step5
          ? stepBtn(-VIEW_STEP_MED, "−5")
          : "";
        const plus5 = opts.step5
          ? stepBtn(VIEW_STEP_MED, "+5")
          : "";
        const plusSteps = (opts.plusSteps || [])
          .map((d) => stepBtn(d, (d > 0
          ? "+"
          : "") + d))
          .join("");
        const before = opts.before || "";
        const after = opts.after || "";
        const below = opts.below || "";
        const controls = `<div class="stepper" role="group" aria-label="${  label  }">${ 
          before  }${left  }${minus5  }${opts.noMinus1
            ? ""
            : stepBtn(-1, "−") 
          }<input class="stat-input" id="stat-${  key  }" type="text" inputmode="numeric" aria-label="${  label  }" value="${  coachView.esc(coachApp.st[key])  }" data-act="stat-input" data-key="${  key  }" data-min="${  min  }"${  max != null
            ? ` data-max="${  max  }"`
            : ""  }>${ 
          stepBtn(1, "+")  }${plusSteps  }${plus5  }${opts.noPlus10
            ? ""
            : stepBtn(10, "+10")  }${after 
          }</div>`;
        return `<div class="ctrl-block"><div class="label">${  String(label).toUpperCase()  }</div>${ 
          below
            ? `<div>${  controls  }${below  }</div>`
            : controls 
          }</div>`;
      }

      const benchComps = COMPS
        .filter((c) => (coachApp.st.comps[c.id] || 0) > 0)
        .map((c) => {
        const n = coachApp.st.comps[c.id];
        return `<div class="bench-chip" draggable="true" data-drag="bench-comp" data-id="${  c.id  }" title="${  coachView.esc(c.full || c.name)  } ×${  n  } (drag off to remove)">${ 
          coachView.compMark(c, VIEW_ICON_BENCH) 
          }${n > 1
            ? `<span class="bench-qty">${  n  }</span>`
            : ""  }</div>`;
      })
        .join("");
      const loot = sanitizeLoot(coachApp
        .st
        .loot);
      const benchLoot = loot
        .map((eq, i) => {
        const label = eq.kind === "item"
          ? ITEM[eq.id].short
          : COMPS
            .find((c) => c.id === eq.id)
            .name;
        return `<div class="bench-chip" draggable="true" data-drag="bench-loot" data-i="${  i  }" title="${  coachView.esc(label)  } (drag off to remove)">${ 
          coachView.heldIcon(eq, VIEW_ICON_SLOT)  }</div>`;
      })
        .join("");
      const benchBar = `<div class="bench-bar" aria-label="Bench inventory">` +
        `<div class="bench-row">${ 
        benchComps || '<span class="bench-empty">Drop components here</span>' 
        }<span class="bench-sep" aria-hidden="true"></span>${ 
        benchLoot || '<span class="bench-empty">Drop items here</span>' 
        }</div></div>`;

      const unitChipHtml = function(u: UnitDef): string {
        const s = coachApp.st.stars[u.id] || 0;
        const on = s > 0;
        const colors = activeTraitColors();
        const trait = u.traits.filter((t) => colors[t])[0] || "";
        const border = colors[trait] || "#8c9096";
        const outline = on
          ? `outline:2px solid ${  colors[trait] || "var(--border-focus)"  };`
          : "";
        const stars = [1, 2, 3]
          .map((n) => `<button type="button" class="star${  s >= n
          ? " on"
          : ""  }" aria-label="${  coachView.esc(u.name)  } ${  n  } star" data-act="star" data-id="${  u.id  }" data-n="${  n  }">${  n  }</button>`)
          .join("");
        const starLabel = on
          ? `${s  }-star`
          : "no stars";
        // Extra bench copies (1–5): below portrait, above stars.
        // Lit colors: 3 = silver, 1/2/4/5 = bronze (see .unit-grid .chip > .seg-row > .seg.on[data-extra]).
        // 3★ disables extras (no fodder toward a further star).
        const gold = s === 3;
        const x = gold
          ? 0
          : (coachApp
            .st
            .extras && coachApp.st.extras[u.id]) || 0;
        const extras = [1, 2, 3, 4, 5]
          .map((n) => {
          const lit = x >= n;
          const onCls = lit
            ? " on"
            : "";
          const disabled = gold
            ? " disabled"
            : "";
          return `<button type="button" class="seg${  onCls  }" aria-pressed="${  lit  }" aria-label="${  coachView.esc(u.name)  } ${  n  } extra cop${  n === 1
            ? "y"
            : "ies"  }" title="${  gold
            ? "Extras unavailable at 3★"
            : "Extra copies (bench fodder)"  }" data-act="extras" data-id="${  u.id  }" data-extra="${  n  }"${  disabled  }>${  n  }</button>`;
        })
          .join("");
        const wornItemLeft: Record<string, number> = {};
        const wornCompIds: string[] = [];
        gearSlots(coachApp.st, u.id).forEach((e) => {
          if (!e)
            return;

          if (e.kind === "item")
            wornItemLeft[e.id] = (wornItemLeft[e.id] || 0) + 1;

          if (e.kind === "comp")
            wornCompIds.push(e.id);
        });
        // The recommended strip is the unit's top ranked items and never changes with gear: an
        // equipped artifact is not in it and does not shift or consume a recommended slot.
        // Duplicate BiS ids (e.g. Kobuko Spirit Visage + 2× Gargoyle) consume one worn copy each.
        const recSlots: Array<{ iid: string; have: boolean }> = [];
        (u.ranked || []).forEach((iid) => {
          if (recSlots.length >= 3)
            return;

          if (isArtifactItem(iid) || !ITEM[iid])
            return;

          if ((wornItemLeft[iid] || 0) > 0) {
            wornItemLeft[iid] -= 1;
            recSlots.push({ iid: iid, have: true });
            return;
          }

          recSlots.push({ iid: iid, have: false });
        });
        const recIds = recSlots.map((s) => s.iid);
        const recs = recSlots
          .map((slot) => {
          const it = ITEM[slot.iid];
          if (!it)
            return "";

          const tip = slot.have
            ? `Best: ${  it.short  } (equipped)`
            : `Best: ${  it.short  } — click to equip`;
          const aria = slot.have
            ? `Recommended ${  it.short  } for ${  u.name  }, equipped`
            : `Equip recommended ${  it.short  } on ${  u.name}`;
          return `<button type="button" class="rec-item${  slot.have
            ? " worn"
            : ""  }" data-act="equip-rec" data-unit="${  coachView.esc(u.id)  }" data-item="${  coachView.esc(slot.iid)  }" title="${  coachView.esc(tip)  }" aria-label="${  coachView.esc(aria)  }">${ 
            coachView.heldIcon({ kind: "item", id: slot.iid }, VIEW_ICON_REC)  }</button>`;
        })
          .join("");
        const recRow = recs
          ? `<div class="rec-row" aria-label="Recommended items for ${  coachView.esc(u.name)  }">${  recs  }</div>`
          : `<div class="rec-row empty" aria-hidden="true"></div>`;
        // Components still needed for recommended items not yet equipped (one icon per slot, recipe order).
        const compSetId = coachApp
          .st
          .set
          ? resolveSetAndStrategy(coachApp
            .st
            .set, coachApp
            .st
            .strategy).set
          : undefined;
        const compIds: string[] = [];
        recSlots.forEach((slot) => {
          if (slot.have)
            return;

          const rec = recipeOf(slot.iid, compSetId);
          if (!rec)
            return;

          if (rec.a)
            compIds.push(rec.a);

          if (rec.b)
            compIds.push(rec.b);
        });
        // Equipped components consume one matching need each (duplicates keep remaining copies).
        wornCompIds.forEach((cid) => {
          const at = compIds.indexOf(cid);
          if (at >= 0)
            compIds.splice(at, 1);
        });
        const compMarks = compIds
          .map((cid) => {
          const c = COMPS.find((x) => x.id === cid);
          if (!c)
            return "";

          const label = c.full || c.name;
          return `<button type="button" class="rec-comp" data-act="equip-rec-comp" data-unit="${  coachView.esc(u.id)  }" data-comp="${  coachView.esc(cid)  }" title="${  coachView.esc(`${label} — click to equip`)  }" aria-label="${  coachView.esc(`Equip ${label} on ${u.name}`)  }">${  coachView.compMark(c, VIEW_ICON_COMP_NEED)  }</button>`;
        })
          .join("");
        // Keep the comps-row height even when every BiS item is filled (layout stays stable).
        const compRow = recIds.length
          ? `<div class="rec-comps" aria-label="Components needed for ${  coachView.esc(u.name)  }">${  compMarks  }</div>`
          : `<div class="rec-comps empty" aria-hidden="true"></div>`;
        // Hyperpop: item-priority # sits left of the three equipped slots (not on the portrait).
        let prioHtml = "";
        const strat = activeStrategy();
        const itemPrio = (strat && strat.itemPrio) || [];
        const prioAt = itemPrio.indexOf(u.id);

        if (prioAt >= 0) {
          prioHtml = `<span class="item-prio" aria-hidden="true" style="${  coachView.unitStoreTypeBadgeStyle(u)  }">${  prioAt + 1  }</span>`;
        }

        const slotRow = `<div class="slot-row">${  prioHtml  }${  [0, 1, 2]
          .map((n) => {
          const eq = gearSlots(coachApp.st, u.id)[n];
          const label = eq
            ? eq.kind === "item"
              ? ITEM[eq.id].short
              : COMPS
                .find((c) => c.id === eq.id)
                .name
            : "Empty item slot";
          return `<div class="slot${  eq
            ? " filled"
            : ""  }" data-drop="slot" data-unit="${  coachView.esc(u.id)  }" data-n="${  n  }"${ 
            eq
              ? ' draggable="true" data-drag="slot"'
              : "" 
            } title="${  coachView.esc(label)  }" aria-label="${  coachView.esc(u.name)  } ${  coachView.esc(label)  }">${ 
            eq
              ? coachView.heldIcon(eq, VIEW_ICON_SLOT)
              : ""  }</div>`;
        })
          .join("")  }</div>`;
        // Set 19: name over the portrait only.
        let portraitLabels = "";

        if (coachApp
          .st
          .set === "set19") {
          const nameHtml = `<span class="name" aria-hidden="true" style="--name-em:${  coachView.portraitNameEm(u.name)  }">${  coachView.esc(u.name)  }</span>`;
          portraitLabels = `<span class="portrait-labels">${  nameHtml  }</span>`;
        }

        // Top → bottom: equipped slots, ideal items, ideal comps, portrait, bench extras, stars.
        return `<div class="chip" data-drop="unit" data-unit="${  coachView.esc(u.id)  }" style="background:${  unitBg(u)  };--unit-border:${  border  };${  outline  }opacity:${  on || u.fallback
          ? 1
          : VIEW_CHIP_DIM  }">${ 
          slotRow  
          }${recRow  
          }${compRow  
          }<button type="button" class="ghost" data-act="cycle-star" data-id="${  coachView.esc(u.id)  }" title="${  coachView.esc(u.fallback
            ? `${u.name  }*`
            : u.name)  }" aria-label="${  coachView.esc(u.name)  }${u.fallback
            ? ", placeholder portrait"
            : ""  }, ${  starLabel  }, click to cycle star level">${ 
          coachView.unitPortrait(u, VIEW_PORTRAIT_CHIP, true)  }${portraitLabels}</button>` +
          `<div class="seg-row" aria-label="Extra copies for ${  coachView.esc(u.name)  }">${  extras  }</div>` +
          `<div class="star-row">${  stars  }</div></div>`;
      }
      /* Strategy strip: rankOrder only. Set catalog may hold every set unit for
         registry/lookup; the Units UI must not dump the full set onto every strategy. */
      const stripUnits = (function (): UnitDef[] {
        const setUnits = activeUnits();
        const strat = activeStrategy();
        const rank = (strat && strat.rankOrder) || [];
        if (!rank.length)
          return setUnits;

        const seen: Record<string, boolean> = {};
        const ordered: UnitDef[] = [];
        rank.forEach((id) => {
          if (!UNIT[id] || seen[id])
            return;

          seen[id] = true;
          ordered.push(UNIT[id]);
        });
        return ordered;
      })();
      const unitTiles = stripUnits
        .map((u) => unitChipHtml(u))
        .join("");

      const storeItemChip = function(it: ItemDef): string {
        return `<button type="button" class="item-chip" draggable="true" data-act="to-bench" data-drag="item" data-id="${  it.id  }" title="${  coachView.esc(it.name)  }" aria-label="${  coachView.esc(it.name)  }">${ 
          coachView.heldIcon({ kind: "item", id: it.id }, VIEW_STORE_ICON, true)  }</button>`;
      }
      const storeCompChip = function(c: CompDef): string {
        return `<button type="button" class="comp-tile" draggable="true" data-act="to-bench" data-drag="comp" data-id="${  c.id  }" title="${  coachView.esc(c.full || c.name)  }" aria-label="${  coachView.esc(c.full || c.name)  }">${ 
          coachView.compMark(c, VIEW_STORE_ICON, true)  }</button>`;
      }
      const storeVhr = '<hr class="store-vhr" aria-hidden="true">';
      // Even 2-row wrap: columns = ceil(n/2) so row lengths differ by at most 1.
      // Optional colsOverride forces a fixed column count (e.g. spat+pan row / tactician row).
      const stripGroup = function(label: string, chips: string[], extraClass?: string, colsOverride?: number): string {
        if (!chips.length)
          return "";

        const cols = colsOverride != null
          ? Math.max(1, colsOverride)
          : Math.max(1, Math.ceil(chips.length / 2));
        return `<div class="strip-group${  extraClass
          ? ` ${  extraClass}`
          : ""  }" style="--cols:${  cols  }" aria-label="${  coachView.esc(label)  }">${ 
          chips.join("")  }</div>`;
      }

      const store = activeStoreOrders();
      const storeItems = store
        .items
        .map((id) => ITEM[id])
        .filter((it) => it && !it.emblem && it.role !== "SPECIAL");
      const byGroup = coachView.groupStoreItems(storeItems);
      const itemGroupBlocks = STORE_ITEM_GROUP_ORDER
        .map((g) => {
        const chips = byGroup[g].map(storeItemChip);
        if (!chips.length)
          return "";

        const cols = Math.max(1, Math.ceil(chips.length / 2));
        const body = `<div class="strip-group" style="--cols:${  cols  }" aria-label="${  coachView.esc(STORE_ITEM_GROUP_LABEL[g])  } items">${ 
          chips.join("")  }</div>`;
        return `<div class="store-item-group" data-store-group="${  g  }" style="${  coachView.storeGroupPillStyle(g)  }">` +
          `<div class="label store-group-pill">${  coachView.esc(STORE_ITEM_GROUP_LABEL[g])  }</div>${  body  }</div>`;
      })
        .filter(Boolean);
      const itemStrip = `<div class="item-strip store-strip-split" aria-label="Items">${ 
        itemGroupBlocks.join(storeVhr)  }</div>`;

      const storeComps = store
        .comps
        .map((id) => COMPS.find((c) => c.id === id))
        .filter(Boolean);
      const specialComps = store
        .specialComps
        .map((id) => COMPS.find((c) => c.id === id))
        .filter(Boolean);
      const specialItems = store
        .specialItems
        .map((id) => ITEM[id])
        .filter(Boolean);
      // Artifacts sit in the spat/pan row (right of pan); craftable tacticians stay below.
      const specialArtifacts = specialItems.filter((it) => it.artifact);
      const tactItems = specialItems.filter((it) => !it.artifact);
      const specialPanChips = specialComps
        .map(storeCompChip)
        .concat(specialArtifacts.map(storeItemChip));
      const specialPanCols = specialPanChips.length || 2;
      // Two stacked grids (no extra VHR): spat+pan[+artifact], then Crown/Cape/Shield.
      const specialPan = stripGroup("Spatula, pan, and artifact", specialPanChips, "special-pan", specialPanCols);
      const specialTact = stripGroup("Tactician items", tactItems.map(storeItemChip), "special-tact", tactItems.length || 3);
      const specialCluster = (specialPan || specialTact)
        ? `<div class="special-cluster" aria-label="Special components">${  specialPan  }${  specialTact  }</div>`
        : "";
      const emblemChips = store
        .emblems
        .map((id) => ITEM[id])
        .filter((it) => it && it.emblem)
        .map(storeItemChip);
      const compTiles =
        stripGroup("Components", storeComps.map(storeCompChip)) +
        storeVhr +
        specialCluster +
        storeVhr +
        stripGroup("Emblems", emblemChips, "emblem-group");

      const foldCallout = function(id: string, title: string, body: string, extraClass?: string): string {
        if (!body)
          return "";

        const closed = !!coachApp.folded[id];
        return `<div class="callout fold${  closed
          ? " is-collapsed"
          : ""  }${extraClass
          ? ` ${  extraClass}`
          : ""  }">` +
          `<button type="button" class="callout-lead fold-head" data-act="fold" data-id="${  id  }" aria-expanded="${  closed
            ? "false"
            : "true"  }">` +
          `<span class="fold-arrow" aria-hidden="true"></span>${  title  }</button>` +
          `<div class="fold-body">${  body  }</div></div>`;
      }
      const traits = foldCallout("traits", "TRAITS", `<div class="traits">${  focus
        .traits
        .map((t) => {
        const max = t.need || Math.max(t.n, 1);
        const pct = Math.max(0, Math.min(VIEW_PCT, Math.round((t.n / max) * VIEW_PCT)));
        const dim = t.name === "Eclipse" && !t.on;
        const traitColors = activeTraitColors();
        const col = dim
          ? "#5a5e66"
          : traitColors[t.name] || "#8c9096";
        const label = t.need
          ? `${t.n  }/${  t.need}`
          : String(t.n);
        return `<div class="trait${  dim
          ? " dim"
          : ""  }${t.on
          ? " on"
          : ""  }"><span class="trait-name">${  coachView.esc(t.name)  }</span>` +
          `<div class="trait-track" role="progressbar" aria-label="${  coachView.esc(t.name)  }" aria-valuenow="${  t.n  }" aria-valuemin="0" aria-valuemax="${  max  }">` +
          `<span class="trait-fill" style="width:${  pct  }%;background:${  col  }"></span></div>` +
          `<span class="trait-count">${  label  }</span></div>`;
      })
        .join("")  }</div>`);
      const artifactList = (activeStrategy() && activeStrategy().artifacts) || [];
      const artifacts = foldCallout("artifacts", "ARTIFACT", artifactList.length
        ? `<ol class="artifact-list">${  artifactList
          .map((a, i) => {
        const icon = a.icon
          ? `<img class="artifact-icon" src="${  coachView.esc(a.icon)  }" alt="" width="28" height="28">`
          : "";
        return `<li><span class="artifact-n" aria-hidden="true">${  i + 1  }.</span>${  icon 
          }<div class="artifact-text"><div class="artifact-name">${  coachView.esc(a.name)  }</div>` +
          `<div class="artifact-meta"><span class="artifact-who">${  coachView.esc(a.holder)  }</span> ${  coachView.esc(a.note)  }</div></div></li>`;
      })
          .join("")  }</ol>`
        : "");

      let moveIdx = 0;
      const renderActionItems = function(list: SuggestedAction[], plain?: boolean, compIconsOnly?: boolean): string {
        return list
          .map((a) => {
          // ORDER steps are numbered by the <ol>; drop the ORDER: prefix and skip the verb-head split.
          // Sub-bullets: "Head\n- item\n- item" → head + nested <ul> (used by Items routing).
          const orderRaw = plain
            ? String(a.text || "").replace(/^\s*ORDER:\s*/i, "")
            : "";
          const orderParts = plain && orderRaw.indexOf("\n- ") >= 0
            ? orderRaw.split("\n- ")
            : null;
          const orderText = orderParts
            ? orderParts[0]
            : orderRaw;
          const label = plain
            ? orderText
            : coachView.actionLabel(a);
          const line = plain
            ? coachView.richLine(orderText, VIEW_ACTION_ICON, false, true)
            : coachView.actionRichLine(a.text, VIEW_ACTION_ICON, a.why, compIconsOnly);
          // Opt-in (strategy.orderSlamUnitOwnership): only the "Slam:" step's sub-lines get ownership colors.
          const slamOwn = !!(plain && orderParts && /^Slam:?\s*$/i.test(orderText.trim())
            && activeStrategy() && activeStrategy().orderSlamUnitOwnership);
          const subList = orderParts && orderParts.length > 1
            ? `<ul class="action-list">${  orderParts
              .slice(1)
              .map((s) => `<li>${  coachView.richLine(s.trim(), VIEW_ACTION_ICON, false, true, false, slamOwn)  }</li>`)
              .join("")  }</ul>`
            : "";

          if (a.craft != null) {
            return `<li><button type="button" class="craft-btn" data-act="craft" data-i="${  a.craft  }" aria-label="${  coachView.esc(label)  }">${ 
              line  }</button></li>`;
          }

          if (a.place && a
            .place
            .loot != null) {
            return `<li><button type="button" class="craft-btn" data-act="place-loot" data-i="${  a
              .place
              .loot  }" data-unit="${  coachView.esc(a
              .place
              .unit)  }" aria-label="${  coachView.esc(label)  }">${ 
              line  }</button></li>`;
          }

          if (a.place) {
            return `<li><button type="button" class="craft-btn" data-act="place-comp" data-id="${  coachView.esc(a
              .place
              .comp)  }" data-unit="${  coachView.esc(a
              .place
              .unit)  }"${ 
              a
                .place
                .from
                ? ` data-from="${  coachView.esc(a
                  .place
                  .from)  }"`
                : "" 
              } aria-label="${  coachView.esc(label)  }">${  line  }</button></li>`;
          }

          if (a.move) {
            const mi = moveIdx++;
            return `<li><button type="button" class="craft-btn" data-act="apply-move" data-i="${  mi  }" aria-label="${  coachView.esc(label)  }">${ 
              line  }</button></li>`;
          }

          return `<li>${  line  }${  subList  }</li>`;
        })
          .join("");
      }
      const sectionCallout = function(id: string, title: string, list: SuggestedAction[], extraClass?: string): string {
        // ACTIONS + STRATEGY always render so both headers stay visible in the tips column.
        // ORDER renders only when a strategy emits ORDER: steps (Set 19 Hyperpop); hidden when empty.
        if (!list.length && id !== "actions" && id !== "strategy")
          return "";

        const empty = id === "strategy"
          ? "No strategy notes."
          : "No immediate actions.";
        const body = list.length
          ? `<ol class="action-list">${  renderActionItems(list, id === "order", id === "actions" && !!(activeStrategy() && activeStrategy().actionCompIconsOnly))  }</ol>`
          : `<p class="action-empty">${  empty  }</p>`;
        return foldCallout(id, title, body, extraClass);
      }
      const actionItems = actions.filter((a) => coachView.actionSection(a.text) === "actions");
      const orderItems = actions.filter((a) => coachView.actionSection(a.text) === "order");
      const strategyItems = actions.filter((a) => coachView.actionSection(a.text) === "strategy");
      // Render order (and move data-i indices) must match movesInDisplayOrder: ACTIONS, ORDER, STRATEGY.
      const actionsCallout = sectionCallout("actions", "ACTIONS", actionItems, tone)
        + sectionCallout("order", "ORDER", orderItems, "order-callout")
        + sectionCallout("strategy", "STRATEGY", strategyItems, "");

      let picker = "";

      if (coachApp.pick) {
        const head = coachApp.moving && occupant
          ? `Click a hex to move ${  UNIT[occupant.id].name  }. An occupied hex swaps.`
          : occupant
            ? `Replace ${  UNIT[occupant.id].name}`
            : "Place a unit";
        const cancel = coachApp.moving && occupant
          ? '<div style="margin-bottom:6px"><button type="button" class="btn" data-act="cancel-move">Cancel</button></div>'
          : "";
        const units = stripUnits
          .map((u) => {
          const onBoard = placed.find((p) => p.id === u.id);
          const here = occupant && occupant.id === u.id;
          const starsHere = here
            ? occupant.stars
            : 0;
          const stars = [1, 2, 3]
            .map((n) => `<button type="button" class="star sm${  starsHere >= n
            ? " on"
            : ""  }" aria-label="${  coachView.esc(u.name)  } ${  n  } star" data-act="put-hex" data-id="${  u.id  }" data-n="${  n  }">${  n  }</button>`)
            .join("");
          return `<div class="chip" style="background:${  unitBg(u)  };${  here
            ? "outline:2px solid var(--border-focus);"
            : ""  }opacity:${  onBoard && !here
            ? VIEW_CHIP_DIM
            : 1  }">` +
            `<button type="button" class="ghost" title="${  coachView.esc(u.name)  }" aria-label="Place ${  coachView.esc(u.name)  }" data-act="put-hex" data-id="${  coachView.esc(u.id)  }" data-n="${  onBoard
              ? onBoard.stars
              : 1  }">${ 
            coachView.unitPortrait(u, VIEW_PICKER_PORTRAIT)  }</button>` +
            `<span class="name" style="font-size:9px">${  coachView.esc(u.name)  }</span>` +
            `<div class="star-row">${  stars  }</div></div>`;
        })
          .join("");
        const boardActs = occupant
          ? '<div class="gap-6" style="margin-top:4px"><button type="button" class="btn" data-act="start-move">Move</button><button type="button" class="btn" data-act="remove-hex">Remove</button></div>'
          : "";
        picker = `<div class="picker"><div class="picker-hint">${  coachView.esc(head)  }</div>${  cancel  }<div class="picker-units">${  units  }</div>${  boardActs  }</div>`;
      }

      const historyOn = !!coachApp.historyOpen;
      const loadOn = !!coachApp.loadOpen;
      const showAugments = coachView.strategyRanksAugments(activeStrategy());
      if (!showAugments && coachApp.refTab === "augments")
        coachApp.refTab = null;

      const railTabs = [
        { id: "ranks", label: "SUGGESTED ITEMS", icon: "../assets/rail-list.png" },
        { id: "grid", label: "RECIPES", icon: "../assets/rail-grid.png?v=2" },
        { id: "effects", label: "ITEM EFFECTS", icon: "../assets/rail-effects.png" }
      ];
      if (showAugments)
        railTabs.push({ id: "augments", label: "AUGMENTS", icon: "../assets/rail-augments.png?v=2" });

      const rail = `<nav class="rail" aria-label="Reference panels">` +
        `<a class="rail-btn" href="https://op.gg/tft/summoners/na/iron-XJDQ" target="_blank" rel="noopener noreferrer" title="STATS" aria-label="STATS">` +
        `<span class="rail-icon" aria-hidden="true" style="background-image:url('../assets/rail-stats.png?v=2')"></span></a>` +
        `<hr class="rail-hr">${ 
        railTabs
          .map((tab) => {
          const on = coachApp.refTab === tab.id;
          return `<button type="button" class="rail-btn${  on
            ? " on"
            : ""  }" title="${  tab.label  }" aria-label="${  tab.label  }" aria-pressed="${  on  }" data-act="rail" data-id="${  tab.id  }">` +
            `<span class="rail-icon" aria-hidden="true" style="background-image:url('${  tab.icon  }')"></span></button>`;
        })
          .join("")  }` +
        `<button type="button" class="rail-btn${  historyOn
          ? " on"
          : ""  }" title="GAME FILE" aria-label="GAME FILE" aria-pressed="${  historyOn  }" data-act="history">` +
        `<span class="rail-icon" aria-hidden="true" style="background-image:url('../assets/rail-download.png?v=1')"></span></button>` +
        `<button type="button" class="rail-btn${  loadOn
          ? " on"
          : ""  }" title="LOAD GAME" aria-label="LOAD GAME" aria-pressed="${  loadOn  }" data-act="load-game">` +
        `<span class="rail-icon" aria-hidden="true" style="background-image:url('../assets/rail-upload.png?v=1')"></span></button>` +
        `</nav>`;

      let modal = "";

      if (coachApp.loadOpen) {
        const err = coachApp.loadError
          ? `<div class="game-file-error" role="alert">${  coachView.esc(coachApp.loadError)  }</div>`
          : "";
        modal = `<div class="modal-scrim" data-act="close-load" aria-hidden="true"></div>` +
          `<div class="modal-wrap"><div class="modal" role="dialog" aria-modal="true" aria-label="Load game">` +
          `<div class="modal-head"><h2 class="modal-h">LOAD GAME</h2></div>` +
          `<button type="button" class="modal-x" aria-label="Close" title="Close" data-act="close-load"></button>` +
          `<div class="game-file-modal"><textarea class="game-file-area" id="game-file-import" aria-label="Paste game file">${  coachView.esc(coachApp.loadDraft || "")  }</textarea>` +
          `${err}<button type="button" class="btn btn-accent" data-act="save-load">SAVE</button></div>` +
          `</div></div>`;
      } else if (coachApp.historyOpen) {
        const gameFile = coachApp.formatGameFile();
        modal = `<div class="modal-scrim" data-act="close-history" aria-hidden="true"></div>` +
          `<div class="modal-wrap"><div class="modal" role="dialog" aria-modal="true" aria-label="Game file">` +
          `<div class="modal-head"><h2 class="modal-h">GAME FILE</h2></div>` +
          `<button type="button" class="modal-x" aria-label="Close" title="Close" data-act="close-history"></button>` +
          `<div class="game-file-modal"><button type="button" class="btn" data-act="copy-history">COPY</button>` +
          `<textarea class="game-file-area" id="game-file-export" readonly aria-label="Game file export">${  coachView.esc(gameFile)  }</textarea></div>` +
          `</div></div>`;
      } else if (coachApp.refTab) {
        const modalTitle = coachApp.refTab === "ranks"
          ? "SUGGESTED ITEMS"
          : coachApp.refTab === "augments"
            ? "AUGMENTS"
            : coachApp.refTab === "effects"
              ? "ITEM EFFECTS"
              : "RECIPES";
        const craftLegend = coachApp.refTab === "grid"
          ? '<div class="craft-legend"><span class="craft-legend-chip carry">CARRY</span><span class="craft-legend-chip tank">TANK</span><span class="craft-legend-chip special">SPECIAL</span></div>'
          : "";
        const body = coachApp.refTab === "ranks"
          ? coachView.renderRanks()
          : coachApp.refTab === "augments"
            ? coachView.renderAugments()
            : coachApp.refTab === "effects"
              ? coachView.renderEffects()
              : coachView.renderCraftGrid();
        modal = `<div class="modal-scrim" data-act="close-modal" aria-hidden="true"></div>` +
          `<div class="modal-wrap"><div class="modal" role="dialog" aria-modal="true" aria-label="${  modalTitle  }">` +
          `<div class="modal-head"><h2 class="modal-h">${  modalTitle  }</h2>${  craftLegend  }</div>` +
          `<button type="button" class="modal-x" aria-label="Close" title="Close" data-act="close-modal"></button>${ 
          body 
          }</div></div>`;
      }

      return `<div class="page">` +
        `<div class="section"><div class="pad-rail">` +
        `<div class="main-grid">` +
        `<div class="board-col">${  actionsCallout 
        }<div class="callout">` +
        `<div class="board-actions"><span class="board-front">FRONT</span><button type="button" class="btn btn-accent" data-act="suggest">UPDATE</button></div>${ 
        coachView.renderHexBoard(placed, spots.bad)  }${picker 
        }</div>${ 
        traits 
        }${artifacts 
        }</div>` +
        `<div class="left-col">` +
        `<div class="callout ctrl-card"><div class="ctrl-grid">` +
        `<div class="ctrl-col ctrl-col-main">` +
        `<div class="ctrl-block"><div class="label">STAGE: ${  coachView.esc(coachApp
          .st
          .stage)  }</div><div class="seg-line"><button type="button" class="nudge-wide" aria-label="Increase stage" data-act="stage-inc">INCREMENT</button>` +
        `<div class="seg-stack"><div class="seg-row" role="group" aria-label="Stage number">${  stageBtns  }</div>` +
        `<div class="seg-row" role="group" aria-label="Round">${  roundBtns  }</div></div></div></div>` +
        `${stepper("HP", "hp", 0, null, { step5: true }) 
        }<div class="ctrl-block"><div class="label">PLAYERS</div><div class="seg-line"><button type="button" class="nudge-wide" aria-label="Decrease players" data-act="players-dec">DECREMENT</button><div class="seg-stack"><div class="seg-row" role="group" aria-label="Players">${  playerBtns  }</div></div></div></div>` +
        `<hr class="ctrl-hr">` +
        `<div class="ctrl-block"><div class="label">LEVEL</div><div class="seg-line"><button type="button" class="nudge-wide" aria-label="Increase level" data-act="level-inc">INCREMENT</button><div class="seg-stack"><div class="seg-row" role="group" aria-label="Level">${  levelBtns  }</div></div></div></div>${ 
        (() => {
          const lv = Math.min(10, Math.max(3, num(coachApp
            .st
            .level, 3)));
          const cheap = !!coachApp
            .st
            .cheapLevels;
          const cap = xpCap(lv, cheap);
          const have = clampXp(lv, coachApp
            .st
            .xp, cheap);
          const rem = cap > 0
            ? Math.max(0, cap - have)
            : 0;
          const cost = goldToBuyXp(rem);
          const xpMeta = cap > 0
            ? `<span class="xp-meta">${  have  } / ${  cap  } XP · ${  cost  } gold to level</span>`
            : '<span class="xp-meta">Max level</span>';
          return stepper("XP", "xp", 0, cap > 0
            ? cap - 1
            : 0, {
            reset: true,
            resetLabel: "RESET",
            noMinus1: true,
            noPlus10: true,
            plusSteps: [2, 4],
            below: xpMeta,
          });
        })() 
        }<hr class="ctrl-hr">${ 
        stepper("Gold", "gold", 0, null, {
          reset: true,
          resetLabel: "RESET",
          before: `<img class="reforger-icon" src="../assets/gold.png" width="28" height="28" alt="Gold">`,
        }) 
        }<div class="ctrl-block"><div class="label">REFORGER</div><div class="reforger-row" role="group" aria-label="Reforger count">` +
        `<img class="reforger-icon" src="../assets/reforger.png" width="28" height="28" alt="Reforger">` +
        `<button type="button" class="icon-btn" aria-label="Decrease reforger" data-act="stat-delta" data-key="reforger" data-d="-1" data-min="0">−</button>` +
        `<input class="stat-input" id="stat-reforger" type="text" inputmode="numeric" aria-label="Reforger" value="${  coachView.esc(coachApp
          .st
          .reforger)  }" data-act="stat-input" data-key="reforger" data-min="0">` +
        `<button type="button" class="icon-btn" aria-label="Increase reforger" data-act="stat-delta" data-key="reforger" data-d="1" data-min="0">+</button>` +
        `</div></div>` +
        `</div>` +
        `<div class="ctrl-col ctrl-col-stats">` +
        `<span class="toolbar">` +
        `<span class="ctrl-block"><span class="label">SET</span>${  coachView.setSelect() 
        }</span><span class="ctrl-block"><span class="label">STRATEGY</span>${  coachView.strategySelect() 
        }</span><button type="button" class="btn btn-accent" data-act="reset">RESET</button>` +
        `</span>` +
        `<label class="check-row" for="chk-randomize" title="When on, Actions may suggest randomizing weak items or components">` +
        `<input id="chk-randomize" type="checkbox" data-act="toggle-randomize"${  coachApp
          .st
          .randomize
          ? " checked"
          : ""  }>` +
        `<span>RANDOMIZED ITEMS</span></label>` +
        `<label class="check-row" for="chk-interest" title="When on, you earn no interest. Actions will not tell you to save for interest.">` +
        `<input id="chk-interest" type="checkbox" data-act="toggle-interest"${  coachApp
          .st
          .interestDisabled
          ? " checked"
          : ""  }>` +
        `<span>INTEREST DISABLED</span></label>` +
        `<label class="check-row" for="chk-cheap-levels" title="When on, every level-up costs 2 less XP (TFT). Floored at 2.">` +
        `<input id="chk-cheap-levels" type="checkbox" data-act="toggle-cheap-levels"${  coachApp
          .st
          .cheapLevels
          ? " checked"
          : ""  }>` +
        `<span>CHEAP LEVELS</span></label>` +
        `</div></div></div>` +
        `<div class="callout store-card">` +
        `<div class="comp-grid store-strip-split">${  compTiles  }</div>` +
        `<hr class="store-hr">${ 
        itemStrip 
        }</div>` +
        `<div class="callout bench-callout" data-drop="bench"><div class="callout-lead">BENCH</div>${  benchBar  }</div>` +
        `<div class="callout">` +
        `<div class="unit-bar"><div class="unit-grid">${  unitTiles  }</div></div>` +
        `</div>` +
        `</div></div></div></div>${ 
        rail  }${modal 
        }</div>`;
    }
}
const coachView = new CoachView();
