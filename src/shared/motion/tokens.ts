/**
 * Shared motion tokens implementing CIC's "Architectural Precision" motion language.
 * Decisive acceleration and smooth deceleration with zero overshoot or horizontal slide clutter.
 */
export const CIC_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_DURATION = {
  fast: 0.24,
  base: 0.45,
  slow: 0.55,
} as const;

export const MOTION_OFFSET = {
  sm: 12,
  md: 18,
} as const;

export const MOTION_VIEWPORT = {
  once: true,
  amount: 0.15,
} as const;

/**
 * Computes capped column-aligned stagger delay so multi-row grids stay crisp
 * without delaying lower rows excessively.
 */
export function staggerDelay(
  index: number,
  columns = 3,
  step = 0.06,
  maxDelay = 0.24
): number {
  const safeCols = Math.max(1, columns);
  return Math.min((index % safeCols) * step, maxDelay);
}
