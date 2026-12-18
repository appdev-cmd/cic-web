import type React from 'react';
import type { PublicNavigationView } from './navigationData';

export function isNavHashHref(href?: string | null): boolean {
  const trimmed = (href ?? '').trim();
  return !trimmed || trimmed === '#';
}

export function resolvePublicNavHref(href: string): string {
  const trimmed = (href ?? '').trim();
  if (!trimmed || trimmed === '#') return '#';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return trimmed.startsWith('/') ? trimmed : `/services/${trimmed.replace(/^\/+/, '')}`;
}

export function viewFromNavSegment(
  segment?: string
): PublicNavigationView | 'search' {
  if (!segment) return 'home';
  if (segment === 'about' || segment === 'gioi-thieu') return 'about';
  if (segment === 'products' || segment === 'san-pham') return 'products';
  if (segment === 'services' || segment === 'dich-vu') return 'services';
  if (segment === 'projects' || segment === 'du-an') return 'projects';
  if (segment === 'news' || segment === 'tin-tuc') return 'news';
  if (segment === 'events' || segment === 'su-kien') return 'events';
  if (segment === 'contact' || segment === 'lien-he') return 'contact';
  if (segment === 'privacy' || segment === 'chinh-sach-bao-mat') return 'privacy';
  if (segment === 'terms' || segment === 'dieu-khoan-su-dung') return 'terms';
  if (segment === 'search' || segment === 'tim-kiem') return 'search';
  return 'home';
}

export interface HandleNavClickOptions {
  event: React.MouseEvent<HTMLAnchorElement>;
  href: string;
  target?: '_blank' | '_self';
  rootLabel: string;
  itemLabel: string;
  hasOnNavigate: boolean;
  navigateTo: (href: string) => void;
  onClose?: () => void;
  setCurrentView: (view: PublicNavigationView | 'search') => void;
  setActiveLink: (label: string) => void;
  setAboutSubTab: (tab: 'overview' | 'structure' | 'experience') => void;
  onSelectService?: (id: string | null) => void;
  onSelectNewsCategory?: (category: string | null) => void;
  resolveNewsCategoryGroup?: (slug?: string, label?: string) => string;
}

/**
 * Unified click handler for dropdown, mega-menu, and mobile drawer submenu links.
 * Avoids duplicating SPA vs Next.js App Router navigation logic across navigation components.
 */
export function handleSubNavClick({
  event,
  href,
  target,
  rootLabel,
  itemLabel,
  hasOnNavigate,
  navigateTo,
  onClose,
  setCurrentView,
  setActiveLink,
  setAboutSubTab,
  onSelectService,
  onSelectNewsCategory,
  resolveNewsCategoryGroup,
}: HandleNavClickOptions): void {
  if (isNavHashHref(href)) {
    event.preventDefault();
    return;
  }

  if (target === '_blank') {
    onClose?.();
    return;
  }

  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }

  const resolved = resolvePublicNavHref(href);
  const linkView = viewFromNavSegment(
    resolved.replace(/^\/en/, '').split('/').filter(Boolean)[0]
  );

  if (hasOnNavigate) {
    event.preventDefault();
  }

  onClose?.();
  navigateTo(resolved);

  if (linkView === 'about') {
    event.preventDefault();
    setCurrentView('about');
    setActiveLink(rootLabel);
    if (/co-cau-to-chuc|organization|structure/i.test(`${href} ${itemLabel}`)) {
      setAboutSubTab('structure');
    } else if (/nang-luc|experience|capacity/i.test(`${href} ${itemLabel}`)) {
      setAboutSubTab('experience');
    } else {
      setAboutSubTab('overview');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (linkView === 'services') {
    setCurrentView('services');
    setActiveLink(rootLabel);
    if (!hasOnNavigate && onSelectService) {
      event.preventDefault();
      onSelectService(itemLabel);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  if (linkView === 'news' && onSelectNewsCategory && resolveNewsCategoryGroup) {
    const queryMatch = resolved.match(/[?&]category=([^&]+)/i);
    const catSlug = queryMatch
      ? decodeURIComponent(queryMatch[1])
      : resolved.split('/').filter(Boolean).pop();
    const group = resolveNewsCategoryGroup(catSlug, itemLabel);
    onSelectNewsCategory(group === 'other' ? 'all' : group);
    if (!hasOnNavigate) {
      event.preventDefault();
      setCurrentView('news');
      setActiveLink(rootLabel);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  setCurrentView(linkView === 'home' ? 'home' : linkView);
  setActiveLink(rootLabel);
}
