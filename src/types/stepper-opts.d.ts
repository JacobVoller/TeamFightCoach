interface StepperOpts{
  resetLabel?: string;
  reset?: boolean;
  step5?: boolean;
  /** Markup placed at the start of the stepper row (e.g. leading icon). */
  before?: string;
  after?: string;
  /** Content under the stepper row (same grid cell as controls). */
  below?: string;
  noMinus1?: boolean;
  noPlus10?: boolean;
  /** Extra +N buttons placed immediately after the single + button. */
  plusSteps?: number[];
}
