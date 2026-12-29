import type { ServiceDomainKey } from './domain/serviceCatalogContract';
import type {
  ServiceLandingConfig,
  ServiceLayoutMode,
  ServiceThemeAccent,
  ServiceVisualPreset,
} from './domain/serviceLandingContract';

export type ServiceLocale = 'vi' | 'en';

export type ServiceViewModel = {
  id: string;
  title: string;
  slug: string;
  slugVi: string;
  slugEn: string;
  summary: string;
  content: string;
  tags: string[];
  domain: ServiceDomainKey;
  image: string;
  published: boolean;
  ordering: number;
  seoTitle: string;
  seoKeywords: string;
  seoDescription: string;
  relatedProductIds: number[];
  layoutMode: ServiceLayoutMode;
  themeAccent: ServiceThemeAccent;
  cardVisualPreset: ServiceVisualPreset;
  author?: string;
  landingConfig: ServiceLandingConfig | null;
};
