export type EventLocale = 'vi' | 'en';

export type EventStatus = 'upcoming' | 'ongoing' | 'past';

export interface EventItemViewModel {
  id: string;
  title: string;
  slug: string;
  chuDe: string;
  place: string;
  timeEvent: string;
  endTime: string;
  specificTime: string;
  linkDangky: string;
  summary: string;
  content: string;
  image: string;
  tags: string[];
  published: boolean;
  isHot: boolean;
  showInHomepage: boolean;
  ordering: number;
  seoTitle: string;
  seoKeyword: string;
  seoDescription: string;
  tawkTo: string;
  status: EventStatus;
  isOpenRegistration: boolean;
  productsRelated: string[];
  newsRelated: string[];
  eventRelated: string[];
  title_en?: string;
  alias_en?: string;
  chu_de_en?: string;
  place_en?: string;
  summary_en?: string;
  content_en?: string;
  seo_title_en?: string;
  seo_keyword_en?: string;
  seo_description_en?: string;
  createdTime?: string;
  updatedTime?: string;
}
