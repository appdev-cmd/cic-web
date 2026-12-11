import type { CmsLocale } from './CmsDataSource';
import type { NewsArticle, NewsCategory, RelatedProductItem } from '../modules/news/types';
import type { CmsMediaPickerItem } from './MediaPickerDataSource';
import type { EventItem, RelatedProductItem as EventRelatedProductItem } from '../modules/events/types';
import type {
  ServiceActivityLog,
  ServiceItem,
  ServiceRelatedContact,
  ServiceUsedByReference,
  ServiceVersion,
} from '../modules/services/types';

export interface NewsModuleData {
  articles: NewsArticle[];
  categories: NewsCategory[];
  relatedProducts: RelatedProductItem[];
  mediaImages?: CmsMediaPickerItem[];
}

import type {
  ServicesPageConfigBilingual,
  ServicesPageCtaOption,
} from '@/features/services/domain/serviceCatalogContract';

export interface ServicesModuleData {
  pageConfig?: ServicesPageConfigBilingual;
  ctaOptionsByLocale?: {
    vi: ServicesPageCtaOption[];
    en: ServicesPageCtaOption[];
  };
  services: ServiceItem[];
    productOptions?: Array<{ id: string; label: string; image?: string; published?: boolean }>;
  activityLogs: ServiceActivityLog[];
  versions: ServiceVersion[];
  usedByReferences: ServiceUsedByReference[];
  relatedContacts: ServiceRelatedContact[];
}

export interface EventsModuleData {
  events: EventItem[];
  relatedArticles: NewsArticle[];
  relatedProducts: EventRelatedProductItem[];
  mediaImages?: CmsMediaPickerItem[];
}

export interface EditorialContentDataSource {
  newsByLocale: Partial<Record<CmsLocale, NewsModuleData>>;
  servicesByLocale: Partial<Record<CmsLocale, ServicesModuleData>>;
  eventsByLocale: Partial<Record<CmsLocale, EventsModuleData>>;
}
