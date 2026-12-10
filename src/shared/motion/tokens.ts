/**
 * Shared motion tokens implementing CIC's "Soft Editorial" motion language.
 * Gentle acceleration, fluid glide, and feather-soft settle tailored to each section's role.
 */
export const CIC_EASE = [0.22, 0.61, 0.36, 1] as const;

export const CIC_EASE_CINEMATIC = 'easeInOut' as const;

export const MOTION_DURATION = {
  fast: 0.35,
  card: 0.6,
  base: 0.75,
  slow: 0.85,
  cinematic: 1.4,
} as const;

export const MOTION_OFFSET = {
  sm: 18,
  md: 28,
  lg: 36,
} as const;

export const MOTION_VIEWPORT = {
  once: true,
  amount: 'some',
  margin: '-60px 0px',
} as const;

/**
 * Computes capped column-aligned stagger delay so multi-row grids stay crisp
 * without delaying lower rows excessively.
 */
export function staggerDelay(
  index: number,
  columns = 3,
  step = 0.1,
  maxDelay = 0.35
): number {
  const safeCols = Math.max(1, columns);
  return Math.min((index % safeCols) * step, maxDelay);
}
