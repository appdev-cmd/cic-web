import 'server-only';
import { unstable_cache } from 'next/cache';
import { getPostgresClient } from '@/server/db/postgres';
import type { MenuGroupDto, MenuItemDto } from '../domain/types';
import {
  normalizeMenuDisplayStyle,
  parseMegaMenuFooterConfig,
} from '../domain/megaMenuContract';
import type { NavDropdownItem, NavLink, NavMegaFooterConfig } from '@/shared/types';
import type { FooterNavigationItem, NavigationDataResult, PublicNavigationView } from '@/web/features/navigation/navigationData';

function resolveViewFromHref(href: string): PublicNavigationView {
  const clean = href.replace(/^\/en/, '').replace(/^\/+/, '').split('?')[0].split('/')[0];
  if (!clean) return 'home';
  if (clean === 'products' || clean === 'san-pham') return 'products';
  if (clean === 'services' || clean === 'dich-vu') return 'services';
  if (clean === 'projects' || clean === 'du-an') return 'projects';
  if (clean === 'news' || clean === 'tin-tuc') return 'news';
  if (clean === 'events' || clean === 'su-kien') return 'events';
  if (clean === 'contact' || clean === 'lien-he') return 'contact';
  if (clean === 'about' || clean === 'gioi-thieu') return 'about';
  if (clean === 'privacy' || clean === 'chinh-sach-bao-mat') return 'privacy';
  if (clean === 'terms' || clean === 'dieu-khoan-su-dung') return 'terms';
  return 'home';
}

export { buildMenuTree } from '../domain/tree';

export async function getMenuGroups(workspace: 'vi' | 'en' = 'vi'): Promise<MenuGroupDto[]> {
  const sql = getPostgresClient();
  const rows =
    workspace === 'en'
      ? await sql`SELECT id, COALESCE(NULLIF(btrim(group_name_en), ''), group_name) AS group_name, published, ordering FROM cic_menus_groups ORDER BY ordering ASC, id ASC`
      : await sql`SELECT id, group_name, published, ordering FROM cic_menus_groups ORDER BY ordering ASC, id ASC`;

  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.group_name || ''),
    published: Boolean(r.published),
    ordering: Number(r.ordering || 1),
  }));
}

function mapRowToMenuItemDto(r: Record<string, unknown>): MenuItemDto {
  return {
    id: String(r.id),
    group_id: String(r.group_id),
    parent_id: r.parent_id != null ? String(r.parent_id) : null,
    depth: Number(r.level || 0),
    display_order: Number(r.ordering || 1),
    label: String(r.name || ''),
    url: String(r.link || '/'),
    open_in_new_tab: r.target === '_blank',
    icon_name: r.icon ? String(r.icon) : undefined,
    is_visible: Boolean(r.published),
    display_style: normalizeMenuDisplayStyle(r.display_style),
    description: typeof r.description === 'string' && r.description.trim() ? r.description.trim() : undefined,
    mega_footer_config: parseMegaMenuFooterConfig(r.mega_footer_config),
  };
}

export async function getAllMenuItems(workspace: 'vi' | 'en' = 'vi'): Promise<MenuItemDto[]> {
  const sql = getPostgresClient();
  const rows =
    workspace === 'en'
      ? await sql`
          SELECT
            id,
            group_id,
            parent_id,
            COALESCE(NULLIF(btrim(name_en), ''), name) AS name,
            COALESCE(NULLIF(btrim(link_en), ''), link) AS link,
            target,
            ordering,
            level,
            published,
            icon,
            display_style,
            COALESCE(NULLIF(btrim(description_en), ''), description) AS description,
            COALESCE(mega_footer_config_en, mega_footer_config) AS mega_footer_config
          FROM cic_menus_items
          ORDER BY group_id ASC, ordering ASC, id ASC
        `
      : await sql`
          SELECT
            id,
            group_id,
            parent_id,
            name,
            link,
            target,
            ordering,
            level,
            published,
            icon,
            display_style,
            description,
            mega_footer_config
          FROM cic_menus_items
          ORDER BY group_id ASC, ordering ASC, id ASC
        `;

  return rows.map((r) => mapRowToMenuItemDto(r as Record<string, unknown>));
}

export async function getMenuItemsByGroup(groupId: number | string, workspace: 'vi' | 'en' = 'vi'): Promise<MenuItemDto[]> {
  const sql = getPostgresClient();
  const gId = Number(groupId);
  const rows =
    workspace === 'en'
      ? await sql`
          SELECT
            id,
            group_id,
            parent_id,
            COALESCE(NULLIF(btrim(name_en), ''), name) AS name,
            COALESCE(NULLIF(btrim(link_en), ''), link) AS link,
            target,
            ordering,
            level,
            published,
            icon,
            display_style,
            COALESCE(NULLIF(btrim(description_en), ''), description) AS description,
            COALESCE(mega_footer_config_en, mega_footer_config) AS mega_footer_config
          FROM cic_menus_items
          WHERE group_id = ${gId}
          ORDER BY ordering ASC, id ASC
        `
      : await sql`
          SELECT
            id,
            group_id,
            parent_id,
            name,
            link,
            target,
            ordering,
            level,
            published,
            icon,
            display_style,
            description,
            mega_footer_config
          FROM cic_menus_items
          WHERE group_id = ${gId}
          ORDER BY ordering ASC, id ASC
        `;

  return rows.map((r) => mapRowToMenuItemDto(r as Record<string, unknown>));
}

const navCache: { vi?: { data: NavigationDataResult; exp: number }; en?: { data: NavigationDataResult; exp: number } } = {};
let navInFlight: Promise<void> | null = null;

const FALLBACK_NAV_RESULT: NavigationDataResult = {
  headerLinks: [],
  footerPrimaryLinks: [],
  footerSolutionLinks: [],
  footerServiceLinks: [],
};

export function invalidateNavigationCache() {
  delete navCache.vi;
  delete navCache.en;
}

function buildNavResultForWorkspace(
  groups: Array<Record<string, unknown>>,
  rawItems: Array<Record<string, unknown>>,
  isEn: boolean
): NavigationDataResult {
  const headerGroup = groups.find((g) => Number(g.ordering || 1) === 1) || groups[0];
  const footerPrimaryGroup = groups.find((g) => Number(g.ordering || 1) === 2) || groups[1];
  const footerSolutionGroup = groups.find((g) => Number(g.ordering || 1) === 3) || groups[2];
  const footerServiceGroup = groups.find((g) => Number(g.ordering || 1) === 4) || groups[3];

  const allItems: Array<Record<string, unknown>> = rawItems.map((i) => ({
    ...i,
    name: isEn ? String(i.name_en || '').trim() || String(i.name || '') : String(i.name || ''),
    link: isEn ? String(i.link_en || '').trim() || String(i.link || '/') : String(i.link || '/'),
    description: isEn
      ? String(i.description_en || '').trim() || String(i.description || '').trim()
      : String(i.description || '').trim(),
    mega_footer_config: isEn ? (i.mega_footer_config_en ?? i.mega_footer_config) : i.mega_footer_config,
  }));

  const headerItems = allItems.filter((i) => String(i.group_id) === String(headerGroup?.id));
  const headerRoots = headerItems
    .filter((i) => i.parent_id == null)
    .filter((root) => {
      const link = String(root.link || '').trim();
      const name = String(root.name || '').trim().toLowerCase();
      return link !== '/' && link !== '/en' && name !== 'trang chủ' && name !== 'home';
    });

  const mapTarget = (raw: unknown): '_blank' | undefined =>
    raw === '_blank' ? '_blank' : undefined;
  const mapIcon = (raw: unknown): string | undefined =>
    typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
  const mapDescription = (raw: unknown): string | undefined =>
    typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;

  const toNavMegaFooter = (raw: unknown): NavMegaFooterConfig | null => {
    const parsed = parseMegaMenuFooterConfig(raw);
    if (!parsed) return null;
    return {
      links: parsed.links.map((item) => ({
        label: item.label,
        href: item.href,
        target: item.open_in_new_tab ? '_blank' : undefined,
      })),
      cta: parsed.cta
        ? {
            label: parsed.cta.label,
            action: parsed.cta.action,
            href: parsed.cta.href,
            target: parsed.cta.open_in_new_tab ? '_blank' : undefined,
          }
        : null,
    };
  };

  const mapDropdownNode = (node: Record<string, unknown>, includeChildren: boolean): NavDropdownItem => {
    const grandChildren = includeChildren
      ? headerItems
          .filter((sub) => String(sub.parent_id) === String(node.id))
          .map((sub) => mapDropdownNode(sub, false))
      : [];

    return {
      name: String(node.name || ''),
      href: String(node.link || '/'),
      target: mapTarget(node.target),
      icon: mapIcon(node.icon),
      description: mapDescription(node.description),
      children: grandChildren.length > 0 ? grandChildren : undefined,
    };
  };

  const headerLinks: NavLink[] = headerRoots.map((root) => {
    const children = headerItems.filter((i) => String(i.parent_id) === String(root.id));
    const displayStyle = normalizeMenuDisplayStyle(root.display_style);
    return {
      name: String(root.name || ''),
      href: String(root.link || '/'),
      target: mapTarget(root.target),
      icon: mapIcon(root.icon),
      displayStyle,
      dropdown:
        children.length > 0
          ? children.map((c) => mapDropdownNode(c, true))
          : undefined,
      megaFooter: displayStyle === 'mega_menu' ? toNavMegaFooter(root.mega_footer_config) : null,
    };
  });

  const mapToFooterItem = (item: Record<string, unknown>): FooterNavigationItem => {
    const href = String(item.link || '/');
    const label = String(item.name || '');
    const view = resolveViewFromHref(href);
    return {
      label,
      href,
      view,
      activeLabel: label,
      target: mapTarget(item.target),
      icon: mapIcon(item.icon),
      reset: ['products', 'services', 'projects', 'news', 'events'].includes(view),
    };
  };

  return {
    headerLinks,
    footerPrimaryLinks: allItems
      .filter((i) => String(i.group_id) === String(footerPrimaryGroup?.id))
      .map(mapToFooterItem),
    footerSolutionLinks: allItems
      .filter((i) => String(i.group_id) === String(footerSolutionGroup?.id))
      .map(mapToFooterItem),
    footerServiceLinks: allItems
      .filter((i) => String(i.group_id) === String(footerServiceGroup?.id))
      .map(mapToFooterItem),
  };
}

const fetchBothNavigationData = unstable_cache(
  async (): Promise<{ vi: NavigationDataResult; en: NavigationDataResult }> => {
    const sql = getPostgresClient();
    const [groups, rawItems] = await Promise.all([
      sql`SELECT id, group_name, group_name_en, published, ordering FROM cic_menus_groups ORDER BY ordering ASC, id ASC`,
      sql`SELECT id, group_id, parent_id, name, name_en, link, link_en, target, ordering, level, icon, display_style, description, description_en, mega_footer_config, mega_footer_config_en FROM cic_menus_items WHERE published = true ORDER BY ordering ASC, id ASC`,
    ]);
    return {
      vi: buildNavResultForWorkspace(groups, rawItems, false),
      en: buildNavResultForWorkspace(groups, rawItems, true),
    };
  },
  ['public-navigation-v2'],
  { revalidate: 120, tags: ['public-navigation'] }
);

async function loadBothNavigationData(): Promise<void> {
  const result = await fetchBothNavigationData();
  const exp = Date.now() + 60_000;
  navCache.vi = { data: result.vi, exp };
  navCache.en = { data: result.en, exp };
}

export async function getNavigationDataFromDb(workspace: 'vi' | 'en' = 'vi'): Promise<NavigationDataResult> {
  const now = Date.now();
  const cached = navCache[workspace];
  if (cached && cached.exp > now) {
    return cached.data;
  }

  try {
    if (!navInFlight) {
      navInFlight = loadBothNavigationData().finally(() => {
        navInFlight = null;
      });
    }
    await navInFlight;
    return navCache[workspace]?.data ?? FALLBACK_NAV_RESULT;
  } catch (err) {
    console.error('[getNavigationDataFromDb fallback]:', err);
    return navCache[workspace]?.data ?? FALLBACK_NAV_RESULT;
  }
}
