import type {
  HomeDevelopedSoftwareItemModel,
  HomeDevelopedSoftwareModel,
} from './models';

/**
 * Returns the canonical default configuration for the Homepage "Developed Software"
 * section in Vietnamese or English (Single Source of Truth across Web, CMS, and Resolvers).
 */
export function getDefaultDevelopedSoftware(
  locale: 'vi' | 'en' = 'vi'
): HomeDevelopedSoftwareModel {
  const isEn = locale === 'en';

  const items: readonly HomeDevelopedSoftwareItemModel[] = isEn
    ? [
        {
          id: 'pms-abcd',
          category: 'Project Management & CDE',
          title: 'PMS-ABCD',
          description:
            'Connect documents, workflows, and BIM models in a unified Common Data Environment.',
          tags: 'CDE · BIM · Project Management',
          logo: '/images/home/software/pms-abcd.webp',
          imageId: '/images/home/software/pms-abcd.webp',
          link: 'https://quanlyduanxaydung.vn/',
          ctaLabel: 'Learn more',
          logoVariant: 'tall',
        },
        {
          id: 'enjicad',
          category: 'Technical CAD Drafting',
          title: 'enjiCAD',
          description:
            'CAD software for engineers supporting native DWG/DXF drafting with perpetual licensing.',
          tags: 'CAD · DWG/DXF · Perpetual License',
          logo: '/images/home/software/enjicad.png',
          imageId: '/images/home/software/enjicad.png',
          link: 'https://enjicad.vn/',
          ctaLabel: 'Learn more',
          logoVariant: 'wide',
        },
        {
          id: 'enjibim',
          category: 'BIM Design & Modeling',
          title: 'enjiBIM',
          description:
            'BIM design and modeling solution for architectural and interior design workflows.',
          tags: 'BIM · Architecture · Interior',
          logo: '/images/home/software/enjibim.svg',
          imageId: '/images/home/software/enjibim.svg',
          link: 'https://enjibim.vn/',
          ctaLabel: 'Learn more',
          logoVariant: 'wide',
        },
        {
          id: 'enjiadc',
          category: 'CAD & BIM Suite',
          title: 'enjiADC',
          description:
            'Combines enjiCAD and enjiBIM to serve both technical CAD drafting and BIM modeling.',
          tags: 'enjiCAD + enjiBIM',
          logo: '/images/home/software/enjiadc.webp',
          imageId: '/images/home/software/enjiadc.webp',
          link: '',
          ctaLabel: 'Coming soon',
          logoVariant: 'wide',
        },
      ]
    : [
        {
          id: 'pms-abcd',
          category: 'Quản lý dự án & CDE',
          title: 'PMS-ABCD',
          description:
            'Kết nối hồ sơ, công việc và mô hình BIM trên một môi trường dữ liệu chung.',
          tags: 'CDE · BIM · Quản lý dự án',
          logo: '/images/home/software/pms-abcd.webp',
          imageId: '/images/home/software/pms-abcd.webp',
          link: 'https://quanlyduanxaydung.vn/',
          ctaLabel: 'Tìm hiểu thêm',
          logoVariant: 'tall',
        },
        {
          id: 'enjicad',
          category: 'Thiết kế bản vẽ kỹ thuật',
          title: 'enjiCAD',
          description:
            'Phần mềm CAD cho kỹ sư Việt, hỗ trợ thiết kế bản vẽ DWG/DXF với bản quyền vĩnh viễn.',
          tags: 'CAD · DWG/DXF · Bản quyền vĩnh viễn',
          logo: '/images/home/software/enjicad.png',
          imageId: '/images/home/software/enjicad.png',
          link: 'https://enjicad.vn/',
          ctaLabel: 'Tìm hiểu thêm',
          logoVariant: 'wide',
        },
        {
          id: 'enjibim',
          category: 'Thiết kế & mô hình hóa BIM',
          title: 'enjiBIM',
          description:
            'Giải pháp thiết kế và mô hình hóa BIM, phục vụ triển khai ý tưởng kiến trúc và nội thất.',
          tags: 'BIM · Kiến trúc · Nội thất',
          logo: '/images/home/software/enjibim.svg',
          imageId: '/images/home/software/enjibim.svg',
          link: 'https://enjibim.vn/',
          ctaLabel: 'Tìm hiểu thêm',
          logoVariant: 'wide',
        },
        {
          id: 'enjiadc',
          category: 'Bộ giải pháp CAD & BIM',
          title: 'enjiADC',
          description:
            'Kết hợp enjiCAD và enjiBIM, đáp ứng nhu cầu thiết kế bản vẽ và mô hình hóa BIM.',
          tags: 'enjiCAD + enjiBIM',
          logo: '/images/home/software/enjiadc.webp',
          imageId: '/images/home/software/enjiadc.webp',
          link: '',
          ctaLabel: 'Đang cập nhật',
          logoVariant: 'wide',
        },
      ];

  return isEn
    ? {
        eyebrow: 'CIC Technology Solutions',
        title: 'Explore Software\nDeveloped by CIC',
        subtitle:
          'Solutions for design, modeling, and project management — empowering engineers and enterprises.',
        footerNote:
          'From technical drawings to project management on a unified digital platform.',
        ctaLabel: 'Request a consultation',
        ctaUrl: '#contact',
        items,
      }
    : {
        eyebrow: 'Giải pháp công nghệ từ CIC',
        title: 'Khám phá các phần mềm\ndo CIC phát triển',
        subtitle:
          'Giải pháp cho thiết kế, mô hình hóa và quản lý dự án. Đồng hành cùng kỹ sư và doanh nghiệp Việt.',
        footerNote: 'Từ bản vẽ kỹ thuật đến quản lý dự án trên nền tảng số.',
        ctaLabel: 'Nhận tư vấn giải pháp',
        ctaUrl: '#contact',
        items,
      };
}

function defaultIdentityUrl(url: unknown): string {
  return typeof url === 'string' ? url.trim() : '';
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Normalizes raw section config JSON for `home.developed_software` into a typed
 * `HomeDevelopedSoftwareModel`, filling missing keys from `fallback`.
 */
export function normalizeDevelopedSoftwareConfig(
  cfg: Record<string, unknown> | null | undefined,
  fallback: HomeDevelopedSoftwareModel,
  normalizeUrl: (url: unknown) => string = defaultIdentityUrl
): HomeDevelopedSoftwareModel {
  if (!isPlainRecord(cfg)) {
    return fallback;
  }

  const rawItems = Array.isArray(cfg.items) ? cfg.items : [];
  const mappedItems: HomeDevelopedSoftwareItemModel[] = rawItems
    .filter((item): item is Record<string, unknown> => isPlainRecord(item))
    .map((item, idx) => {
      const fbItem = fallback.items[idx];
      const rawImageId =
        typeof item.imageId === 'string' && item.imageId.trim()
          ? item.imageId.trim()
          : typeof item.logo === 'string' && item.logo.trim()
            ? item.logo.trim()
            : fbItem?.imageId ?? fbItem?.logo ?? '';
      const resolvedLogo = normalizeUrl(item.imageId ?? item.logo ?? rawImageId) || rawImageId;
      const logoVariant: 'tall' | 'wide' =
        item.logoVariant === 'tall'
          ? 'tall'
          : item.logoVariant === 'wide'
            ? 'wide'
            : fbItem?.logoVariant ?? 'wide';

      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : fbItem?.id ?? `dev-sw-${idx + 1}`,
        category: typeof item.category === 'string' ? item.category : fbItem?.category ?? '',
        title: typeof item.title === 'string' ? item.title : fbItem?.title ?? '',
        description:
          typeof item.description === 'string'
            ? item.description
            : typeof item.desc === 'string'
              ? item.desc
              : fbItem?.description ?? '',
        tags: typeof item.tags === 'string' ? item.tags : fbItem?.tags ?? '',
        logo: resolvedLogo,
        imageId: rawImageId || undefined,
        link: typeof item.link === 'string' ? item.link.trim() : fbItem?.link ?? '',
        ctaLabel: typeof item.ctaLabel === 'string' ? item.ctaLabel : fbItem?.ctaLabel ?? '',
        logoVariant,
      };
    });

  return {
    eyebrow: typeof cfg.eyebrow === 'string' ? cfg.eyebrow : fallback.eyebrow,
    title: typeof cfg.title === 'string' && cfg.title.trim() ? cfg.title : fallback.title,
    subtitle: typeof cfg.subtitle === 'string' ? cfg.subtitle : fallback.subtitle,
    footerNote: typeof cfg.footerNote === 'string' ? cfg.footerNote : fallback.footerNote,
    ctaLabel: typeof cfg.ctaLabel === 'string' ? cfg.ctaLabel : fallback.ctaLabel,
    ctaUrl: typeof cfg.ctaUrl === 'string' && cfg.ctaUrl.trim() ? cfg.ctaUrl.trim() : fallback.ctaUrl,
    items: mappedItems.length > 0 ? mappedItems : fallback.items,
  };
}
