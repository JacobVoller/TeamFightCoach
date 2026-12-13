/** Public surface of `logic/guidance.ts` (the shared GUIDANCE / PLAY / Unlock panel finalizer). */
interface StrategyGuidance {
  encodeGuidance(g: GuidanceResult): string;
  decodeGuidance(text: string | null | undefined): GuidanceResult | null;
  encodePlay(entries: PlayEntry[]): string;
  decodePlay(text: string | null | undefined): PlayEntry[] | null;
  encodeUnlock(hint: UnlockHint): string;
  decodeUnlock(text: string | null | undefined): UnlockHint | null;
  kindOf(text: string | null | undefined): "guidance" | "play" | "unlock" | null;
  mergePlay(entries: PlayEntry[] | null | undefined): PlayEntry[];
  openUnlocks(st: CoachState, hints: UnlockHint[] | null | undefined): UnlockHint[];
  itemPool(): string[];
  compute(st: CoachState, strat: StrategyDef | null | undefined, built?: SuggestBuildsResult | null): GuidanceResult;
  finalize(
    st: CoachState,
    strat: StrategyDef | null | undefined,
    focus: DecideResult | null | undefined,
    actions: SuggestedAction[],
    built?: SuggestBuildsResult | null
  ): SuggestedAction[];
  owns(st: CoachState, uid: string): boolean;
}
