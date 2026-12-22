/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: number;
  name: string;
  price: string;
  description: string;
  desc?: string;
  field: string;
  categories?: string[];
  brand: string;
  app: string;
  applications?: string[];
  tags?: string[];
  img: string;
  icon?: string;
  productTypeId?: number;
  productType?: string;
  slides?: string[];
  overviewHtml?: string;
  featuresHtml?: string;
  videoUrl?: string;
  documents?: { id?: string; name: string; size?: string; url?: string }[];
  relatedProductIds?: number[];
  landingPage?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface Project {
  id: number;
  type: 'software' | 'equipment' | 'services';
  img: string;
  location: string;
  name: string;
  tags: string[];
  size?: 'wide' | 'tall' | 'small' | 'full';
  short?: string;
  service?: string;
  client?: string;
  description?: string;
  category?: string;
}

export interface NewsItem {
  category: string;
  title: string;
  date: string;
  desc: string;
  img: string;
}

export interface Partner {
  name: string;
  logo: string;
}

export interface HeroSlide {
  img: string;
  title: string;
  sub: string;
}

export interface NavDropdownItem {
  name: string;
  href: string;
  target?: '_blank' | '_self';
  icon?: string;
  description?: string;
  children?: NavDropdownItem[];
}

export interface NavMegaFooterConfig {
  links: Array<{
    label: string;
    href: string;
    target?: '_blank' | '_self';
  }>;
  cta?: {
    label: string;
    action: 'consultation' | 'link';
    href?: string;
    target?: '_blank' | '_self';
  } | null;
}

export interface NavLink {
  name: string;
  href: string;
  active?: boolean;
  target?: '_blank' | '_self';
  icon?: string;
  displayStyle?: 'dropdown' | 'mega_menu';
  dropdown?: NavDropdownItem[];
  megaFooter?: NavMegaFooterConfig | null;
}

export interface EventSpeaker {
  name: string;
  role: string;
  company: string;
  avatar?: string;
  bio?: string;
}

export interface EventAgendaItem {
  time: string;
  title: string;
  description?: string;
  speaker?: string;
}

export interface EventItem {
  id: string;
  slug?: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  img: string;
  date: string; // e.g. "15/08/2026"
  startDate: string; // ISO string "2026-08-15"
  endDate?: string;
  location: string;
  address?: string;
  eventType?: string; // e.g. "Webinar", "Workshop", "Hội thảo", "Triển lãm", "Lễ ký kết"
  isFeatured?: boolean; // Highlight for Hero Event
  ordering?: number;
  status: 'upcoming' | 'ongoing' | 'past'; // upcoming = Sắp diễn ra, ongoing = Đang diễn ra, past = Đã diễn ra
  isOpenRegistration: boolean; // Đang mở đăng ký
  registrationUrl?: string;
  relatedEventIds?: string[];
  relatedProductIds?: string[];
  relatedNewsIds?: string[];
  targetAudience?: string[];
  agenda?: EventAgendaItem[];
  speakers?: EventSpeaker[];
  media: {
    gallery: string[];
    videoUrl?: string;
  };
  documents: {
    name: string;
    size: string;
    url: string;
  }[];
}

export interface EventRelatedNewsItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  image: string;
  date: string;
  categoryName?: string;
}

export interface EventRegistration {
  requestId?: string;
  eventId: string;
  eventTitle: string;
  fullName: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  attendeesCount: number;
  note?: string;
  consent: boolean;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  registeredAt: string;
}
