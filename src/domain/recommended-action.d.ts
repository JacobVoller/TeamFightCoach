/**
 * Structured recommendation action (no display strings).
 * UI formatter turns reasonCode + params into legacy SuggestedAction text.
 */
interface RecommendedAction{
  readonly kind: RecommendedActionKind;
  readonly reasonCode: string;
  readonly params?: Readonly<Record<string, string | number | boolean | null>>;
  readonly whyCode?: string;
  readonly whyParams?: Readonly<Record<string, string | number | boolean | null>>;
  readonly unit?: UnitId;
  readonly item?: ItemId;
  readonly comp?: CompId;
  readonly from?: UnitId;
  readonly to?: UnitId | null;
  readonly craft?: number | null;
  readonly place?: PlaceAction | null;
  readonly move?: MoveAction | null;
}