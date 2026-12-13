/** One action in a suggestedActions batch whose destination unit had no free slot when the action ran. */
export interface CapacityViolation {
  index: number;
  text: string;
  why: string;
}
