import { z } from 'zod';

export const MENU_DISPLAY_STYLES = ['dropdown', 'mega_menu'] as const;
export type MenuDisplayStyle = (typeof MENU_DISPLAY_STYLES)[number];

export interface MegaMenuFooterLink {
  label: string;
  href: string;
  open_in_new_tab?: boolean;
}

export interface MegaMenuFooterCta {
  label: string;
  action: 'consultation' | 'link';
  href?: string;
  open_in_new_tab?: boolean;
}

export interface MegaMenuFooterConfig {
  links: MegaMenuFooterLink[];
  cta?: MegaMenuFooterCta | null;
}

export const menuDisplayStyleSchema = z.enum(MENU_DISPLAY_STYLES);

export const megaMenuFooterLinkSchema = z.object({
  label: z.string().trim().min(1, 'Nhãn liên kết không được để trống.').max(160),
  href: z.string().trim().min(1, 'Đường dẫn liên kết không được để trống.').max(255),
  open_in_new_tab: z.boolean().optional().default(false),
});

export const megaMenuFooterCtaSchema = z
  .object({
    label: z.string().trim().min(1, 'Nhãn nút CTA không được để trống.').max(120),
    action: z.enum(['consultation', 'link']),
    href: z.string().trim().max(255).optional(),
    open_in_new_tab: z.boolean().optional().default(false),
  })
  .superRefine((value, ctx) => {
    if (value.action === 'link' && (!value.href || !value.href.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Nút CTA dạng liên kết cần có đường dẫn.',
        path: ['href'],
      });
    }
  });

export const megaMenuFooterConfigSchema = z.object({
  links: z.array(megaMenuFooterLinkSchema).max(6).default([]),
  cta: megaMenuFooterCtaSchema.nullable().optional(),
});

export const saveMenuItemInputSchema = z.object({
  id: z.string().trim().optional(),
  group_id: z.string().trim().min(1, 'Thiếu nhóm menu.'),
  parent_id: z.string().trim().nullable(),
  depth: z.number().int().min(0).max(4),
  display_order: z.number().int().min(0).max(10000),
  label: z.string().trim().min(1, 'Nhãn hiển thị không được để trống.').max(255),
  url: z.string().trim().min(1, 'Đường dẫn không được để trống.').max(255),
  open_in_new_tab: z.boolean().default(false),
  icon_name: z.string().trim().max(255).optional(),
  is_visible: z.boolean().default(true),
  display_style: menuDisplayStyleSchema.optional().default('dropdown'),
  description: z.string().trim().max(500).nullable().optional(),
  mega_footer_config: megaMenuFooterConfigSchema.nullable().optional(),
});

/**
 * Normalizes persisted display_style values safely to a known menu display mode.
 */
export function normalizeMenuDisplayStyle(raw: unknown): MenuDisplayStyle {
  return raw === 'mega_menu' ? 'mega_menu' : 'dropdown';
}

/**
 * Parses and cleans JSON/object Mega Menu footer configuration; returns null when empty.
 */
export function parseMegaMenuFooterConfig(raw: unknown): MegaMenuFooterConfig | null {
  if (!raw) return null;

  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      candidate = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  if (!candidate || typeof candidate !== 'object') return null;

  const obj = candidate as Record<string, unknown>;
  const rawLinks = Array.isArray(obj.links) ? obj.links : [];
  const links: MegaMenuFooterLink[] = [];

  for (const entry of rawLinks) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const label = typeof item.label === 'string' ? item.label.trim() : '';
    const href = typeof item.href === 'string' ? item.href.trim() : '';
    if (!label || !href) continue;
    links.push({
      label,
      href,
      open_in_new_tab: Boolean(item.open_in_new_tab),
    });
  }

  let cta: MegaMenuFooterCta | null = null;
  if (obj.cta && typeof obj.cta === 'object') {
    const rawCta = obj.cta as Record<string, unknown>;
    const label = typeof rawCta.label === 'string' ? rawCta.label.trim() : '';
    const action = rawCta.action === 'link' ? 'link' : 'consultation';
    const href = typeof rawCta.href === 'string' ? rawCta.href.trim() : undefined;
    if (label && (action === 'consultation' || Boolean(href))) {
      cta = {
        label,
        action,
        href: action === 'link' ? href : undefined,
        open_in_new_tab: Boolean(rawCta.open_in_new_tab),
      };
    }
  }

  if (links.length === 0 && !cta) {
    return null;
  }

  return { links, cta };
}

/**
 * Provides a clean default Mega Menu bottom utility bar (without icons) for CMS initialization.
 */
export function createDefaultMegaFooterConfig(locale: 'vi' | 'en'): MegaMenuFooterConfig {
  if (locale === 'en') {
    return {
      links: [
        {
          label: 'Training & Technology Transfer',
          href: '/en/services/training-and-technology-transfer',
          open_in_new_tab: false,
        },
        {
          label: 'Explore Software & Equipment →',
          href: '/en/products',
          open_in_new_tab: false,
        },
      ],
      cta: {
        label: 'Request Consultation',
        action: 'consultation',
      },
    };
  }

  return {
    links: [
      {
        label: 'Đào tạo & chuyển giao',
        href: '/services/dao-tao-va-chuyen-giao',
        open_in_new_tab: false,
      },
      {
        label: 'Xem Sản phẩm phần mềm & thiết bị →',
        href: '/products',
        open_in_new_tab: false,
      },
    ],
    cta: {
      label: 'Nhận tư vấn',
      action: 'consultation',
    },
  };
}
