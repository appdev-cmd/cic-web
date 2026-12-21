import type { ServiceDomainKey } from '@/features/services/domain/serviceCatalogContract';
import type {
  ServiceLandingConfig,
  ServiceLayoutMode,
  ServiceThemeAccent,
  ServiceVisualPreset,
} from '@/features/services/domain/serviceLandingContract';

export interface ServiceDetail {
  id: string;
  slug?: string;
  title: string;
  tagline?: string;
  shortDesc: string;
  /** Presentation grouping used by the current mockup; not a Service DB relation. */
  category: string;
  domain?: ServiceDomainKey;
  image: string;
  tags?: string[];
  htmlContent: string;
  relatedProductIds?: number[];
  layoutMode?: ServiceLayoutMode;
  themeAccent?: ServiceThemeAccent;
  cardVisualPreset?: ServiceVisualPreset;
  landingConfig?: ServiceLandingConfig | null;
  whyNeedTitle?: string;
  whyNeed?: string[];
  scopeTitle?: string;
  scope?: { title: string; desc?: string; list?: string[]; img?: string }[];
  process?: { step: string; title: string; desc: string }[];
  benefits?: string[];
  media?: {
    type?: 'image' | 'text_block';
    url?: string;
    title?: string;
    content?: string;
    caption?: string;
  }[];
  stateCollaboration?: {
    title: string;
    items: { title: string; desc: string; img?: string }[];
  };
  intlCollaboration?: { title: string; desc: string; img?: string };
}
