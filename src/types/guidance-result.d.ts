/** STRATEGY panel GUIDANCE: up to 5 component ids and exactly 10 completed-item ids (most valuable first). */
interface GuidanceResult {
  components: string[];
  items: string[];
  /** True when no component is worth chasing (the panel shows "Any component" copy instead of icons). */
  componentsCovered: boolean;
}
