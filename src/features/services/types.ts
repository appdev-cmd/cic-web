import type { ServiceDomainKey } from './domain/serviceCatalogContract';

export type ServiceLocale = 'vi' | 'en';

export type ServiceViewModel = {
  id: string;
  title: string;
  slug: string;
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
};
