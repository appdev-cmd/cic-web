export const FEATURED_CONTENT_LIMITS = {
  news: 6,
  event: 5,
  project: 4,
  product: 6,
  service: 4,
} as const;

export type FeaturedContentType = keyof typeof FEATURED_CONTENT_LIMITS;
