/** Rendering helpers for the STRATEGY panel tests: render a state through `coachView.page` and parse its lists. */
import type { CoachVm } from "./harness";
import type { GuidanceFixtures } from "./guidance-fixtures";
import type { PanelItem } from "./panel-item";

export type { PanelItem } from "./panel-item";

export class StrategyPanelDom {
  ctx: CoachVm;
  fx: GuidanceFixtures;

  constructor(ctx: CoachVm, fx: GuidanceFixtures) {
    this.ctx = ctx;
    this.fx = fx;
  }

  /** The whole coach page for `s` (the same call the app makes). */
  page(s: CoachState): string {
    const ctx = this.ctx;
    const run = this
      .fx
      .run(s);
    ctx.coachApp = Object.assign({ st: null as unknown as CoachState }, ctx.coachApp || {}, {
      st: s,
      pick: null,
      moving: false,
      dragOver: null,
      dragging: null,
      recipe: null,
      folded: { traits: true, artifacts: true },
      refTab: null
    });
    const spots = ctx
      .coach
      .sets
      .placementNotes(s.placed, s);
    return ctx
      .coachView
      .page(s.placed, run.focus, spots, run.actions);
  }

  /** Top-level `<li>`s of the STRATEGY callout's list. */
  strategyItems(html: string): PanelItem[] {
    const from = html.indexOf('data-id="strategy"');
    const rest = html.slice(from);
    const start = rest.indexOf("<ol");
    return this.parseList(rest.slice(start));
  }

  /** Parses the first list in `html` (stops when it closes) into its top-level items and their nested lists. */
  parseList(html: string): PanelItem[] {
    const out: PanelItem[] = [];
    const stack: Array<{ tag: string; at: number; item: PanelItem | null }> = [];
    let m: RegExpExecArray | null = null;
    const re = /<(\/?)(ol|ul|li)\b[^>]*>/g;

    while ((m = re.exec(html))) {
      const closing = m[1] === "/";
      const tag = m[2];

      if (!closing)
        stack.push({ tag: tag, at: m.index, item: null });
      else {
        const top = stack.pop();
        const depth = stack.length;

        if (tag === "li" && top)
          this.close(top.at, m.index + m[0].length, html, depth, out);

        if (tag !== "li" && depth === 0)
          break;
      }
    }

    return out;
  }

  /** Visible text of an HTML fragment, whitespace collapsed. */
  text(html: string): string {
    return html
      .replace(/<[^>]+>/g, "")
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  /** Tooltip names of every `.tok` icon in the fragment, in order. */
  icons(html: string): string[] {
    const names: string[] = [];
    const re = /<span class="tok" title="([^"]*)"/g;
    let m: RegExpExecArray | null = null;

    while ((m = re.exec(html)))
      names.push(m[1].replace(/&#39;/g, "'").replace(/&amp;/g, "&"));

    return names;
  }

  private close(start: number, end: number, html: string, depth: number, out: PanelItem[]): void {
    if (depth > 1)
      return;

    const raw = html.slice(start, end);
    const nested = raw.search(/<(ol|ul)\b/);
    const own = nested < 0
      ? raw
      : raw.slice(0, nested);
    const sub = nested < 0
      ? []
      : this.parseList(raw.slice(nested));
    const listTag = nested < 0
      ? ""
      : (raw
        .slice(nested)
        .match(/^<(ol|ul)/) as RegExpMatchArray)[1];

    if (depth === 1)
      out.push({ html: raw, own: own, sub: sub, listTag: listTag });
  }
}
