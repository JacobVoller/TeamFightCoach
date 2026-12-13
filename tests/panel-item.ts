/** One parsed `<li>` of a rendered panel list. */
export interface PanelItem {
  /** Raw HTML of the whole item, nested list included. */
  html: string;
  /** HTML before the nested list (the item's own line). */
  own: string;
  /** Items of the nested list (empty when there is none). */
  sub: PanelItem[];
  /** "ol" / "ul" of the nested list, "" when none. */
  listTag: string;
}
