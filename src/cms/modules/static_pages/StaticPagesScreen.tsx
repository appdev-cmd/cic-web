'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Loader2, X } from 'lucide-react';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import type { CmsLocale } from '../../data/CmsDataSource';
import type { CmsMediaPickerItem } from '../../data/MediaPickerDataSource';
import { CmsButton } from '../../components/ui/CmsButton';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { PageBuilderEditor } from './PageBuilderEditor';
import { PageBuilderPreviewModal } from './PageBuilderPreviewModal';
import { type PageInlineSeoValues } from './builder/PageInlineSeoPanel';
import { PageDirectoryListView } from './builder/PageDirectoryListView';
import { getDefaultAboutOfferings } from '@/shared/page-content/aboutOfferingsDefaults';
import { getDefaultDevelopedSoftware } from '@/shared/page-content/developedSoftwareDefaults';
import { getMediaPickerItemsAction } from '@/features/media/server/actions';
import type {
  CmsStaticPageListItem,
  SaveDraftInput,
  StaticPageFullDetail,
  StaticPageRevisionDetail,
} from '@/features/static-pages/types';
import type {
  PageBuilderEntityOption,
  PageBuilderEntityType,
  PageBuilderPage,
  PageBuilderReference,
  PageBuilderSection,
  PageBuilderVersion,
} from './pageBuilderTypes';
import {
  savePageDraftAction,
  savePageSeoAction,
  publishPageAction,
  createLegalPageAction,
  getCmsPageDetailAction,
  getCmsPageRevisionAction,
  getPageBuilderEntityOptionsAction,
  syncPageLocaleStructureAction,
} from '@/features/static-pages/server/actions';
import {
  getLegacyAboutCapacityContent,
  getLegacyAboutPageContent,
  getLegacyHomePageContent,
} from '@/shared/page-content/legacyPageContent';
import { deepClone } from './editor/editorUtils';

interface StaticPagesScreenProps {
  pagesByLocale: Record<'vi' | 'en', CmsStaticPageListItem[]>;
  capabilities: {
    edit: boolean;
    publish: boolean;
    createLegal: boolean;
  };
}

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const shortSlug = (value: string) =>
  slugify(value).split('-').slice(0, 6).join('-').slice(0, 42).replace(/-$/, '');

const defaultEcosystemItems = [
  {
    id: 'software-solutions',
    link: '/solutions',
    view: 'software',
    badge: 'Phần mềm chuyên ngành',
    title: 'Phần mềm và Giải pháp Kỹ thuật',
    imageId: '/banner_hero/35_nam_thanh_lap_cong_ty_1.jpg',
    activeLink: 'Giải pháp',
    description: 'Bộ công cụ phân tích, thiết kế kết cấu, mô phỏng và quản lý dữ liệu kỹ thuật hàng đầu thế giới.',
  },
  {
    id: 'digital-bim',
    link: '/services/tu-van-chuyen-doi-so-bim',
    view: 'services',
    badge: 'Chuyển đổi số & BIM',
    title: 'Tư vấn Chuyển đổi số & BIM',
    imageId: '/banner_hero/35_nam_thanh_lap_cong_ty_2.jpg',
    serviceId: 'tu-van-chuyen-doi-so-bim',
    activeLink: 'Dịch vụ',
    description: 'Đồng hành xây dựng chiến lược, quy trình BIM, CDE và đào tạo chuyển giao công nghệ chuẩn quốc tế.',
  },
  {
    id: 'technology-equipment',
    link: '/products',
    view: 'products',
    badge: 'Thiết bị & IoT',
    title: 'Thiết bị công nghệ',
    imageId: '/banner_hero/He_sinh_thai_giai_phap_so.png',
    activeLink: 'Sản phẩm',
    description: 'Thiết bị khảo sát, kiểm định, đo đạc, UAV, LiDAR và GPR phục vụ ngành kỹ thuật.',
  },
  {
    id: 'net-zero',
    link: '/services/tu-van-kiem-ke-khi-nha-kinh',
    view: 'services',
    badge: 'Sustainability',
    title: 'Net Zero và phát triển bền vững',
    imageId: '/banner_hero/dan_dau_chuyen_doi_so.png',
    serviceId: 'tu-van-kiem-ke-khi-nha-kinh',
    activeLink: 'Dịch vụ',
    description: 'Giải pháp kiểm kê phát thải, LCA, EPD, CBAM và xây dựng lộ trình Net Zero.',
  },
  {
    id: 'consulting-training',
    link: '/services',
    view: 'services',
    badge: 'Tư vấn chuyên sâu',
    title: 'Tư vấn & Đào tạo',
    imageId: '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
    serviceId: null,
    activeLink: 'Dịch vụ',
    description: 'Đồng hành chuyển đổi số, triển khai công nghệ AI, Net Zero và BIM chuyên sâu.',
  },
];

const defaultExperienceItems = [
  {
    title: 'Phát triển nguồn nhân lực chất lượng cao',
    description:
      'Chú trọng đào tạo, phát triển nguồn nhân sự chất lượng cao, thu hút nhân sự trẻ, chất lượng, nhiệt huyết và sẵn sàng học hỏi, tiếp cận công nghệ mới.',
    imageId: '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
  },
  {
    title: 'Đối tác chiến lược với các hãng công nghệ danh tiếng',
    description:
      'Hợp tác sâu rộng với hơn 100 hãng công nghệ, sản xuất phần mềm, thiết bị danh tiếng trên thế giới. Là partner chính thức tại Việt Nam.',
    imageId: '/banner_hero/dan_dau_chuyen_doi_so.png',
  },
  {
    title: 'Cập nhật xu hướng công nghệ hàng đầu',
    description:
      'Đa dạng sản phẩm, dịch vụ về các giải pháp phần mềm, khoa học công nghệ hàng đầu trong các ngành kỹ thuật.',
    imageId: '/banner_hero/He_sinh_thai_giai_phap_so.png',
  },
];

const defaultGalleryImages = [
  '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
  '/banner_hero/dan_dau_chuyen_doi_so.png',
  '/banner_hero/He_sinh_thai_giai_phap_so.png',
  '/banner_hero/Phan_mem_ban_quyen_chinh_hang.jpg',
];

function enrichSectionConfig(
  sectionKey: string,
  rawConfig: Record<string, any> | null | undefined
): Record<string, any> {
  const cfg = { ...(rawConfig || {}) };
  if (sectionKey === 'home.hero') {
    const legacyHero = getLegacyHomePageContent().hero;
    if (!cfg.badge) cfg.badge = legacyHero?.badge ?? 'Leading Innovation since 1990';
    const rawSlides =
      Array.isArray(cfg.slides) && cfg.slides.length > 0
        ? cfg.slides
        : deepClone(legacyHero?.slides ?? []);
    cfg.slides = rawSlides.map((s: Record<string, any>, idx: number) => {
      const fallback = legacyHero?.slides?.[idx % Math.max(1, legacyHero?.slides?.length ?? 1)];
      const title =
        typeof s?.title === 'string' && s.title.trim() ? s.title : (fallback?.title ?? '');
      const subtitle =
        typeof s?.subtitle === 'string' && s.subtitle.trim()
          ? s.subtitle
          : typeof s?.sub === 'string' && s.sub.trim()
            ? s.sub
            : (fallback?.sub ?? '');
      const backgroundImageId =
        typeof s?.backgroundImageId === 'string' && s.backgroundImageId.trim()
          ? s.backgroundImageId
          : typeof s?.img === 'string' && s.img.trim()
            ? s.img
            : (fallback?.img ?? '/banner_hero/doi_tac_cong_nghe_chien_luoc.png');
      return {
        ...s,
        title,
        subtitle,
        sub: subtitle,
        backgroundImageId,
        img: backgroundImageId,
      };
    });
    if (!Array.isArray(cfg.tickerItems) || cfg.tickerItems.length === 0) {
      cfg.tickerItems = deepClone(
        Array.isArray(cfg.marqueeTexts) && cfg.marqueeTexts.length > 0
          ? cfg.marqueeTexts
          : (legacyHero?.marqueeTexts ?? [])
      );
    }
  }
  if (sectionKey === 'home.stats' && (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0)) {
    cfg.items = deepClone(getLegacyHomePageContent().stats?.items ?? []);
  }
  if (sectionKey === 'home.ecosystem' && (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0)) {
    cfg.items = defaultEcosystemItems;
  }
  if (sectionKey === 'home.developed_software' && (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0)) {
    cfg.items = deepClone(getDefaultDevelopedSoftware('vi').items);
  }
  if (sectionKey === 'home.partners' && (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0)) {
    cfg.items = deepClone(getLegacyHomePageContent().partners?.items ?? []);
  }
  if (sectionKey === 'home.awards' && (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0)) {
    cfg.items = deepClone(getLegacyHomePageContent().awards?.items ?? []);
  }
  if (sectionKey === 'about.hero') {
    if (!cfg.badge) cfg.badge = 'Về chúng tôi';
    if (!cfg.title) cfg.title = 'HƠN 35 NĂM NHỊP BƯỚC CÙNG CÔNG NGHỆ';
    if (!cfg.subtitle) {
      cfg.subtitle =
        'Tiên phong cung cấp giải pháp phần mềm kỹ thuật, thiết bị công nghệ và tư vấn chuyển đổi số toàn diện cho ngành Xây dựng Việt Nam.';
    }
    if (!cfg.backgroundImageId) {
      cfg.backgroundImageId = '/banner_hero/doi_tac_cong_nghe_chien_luoc.png';
    }
  }
  if (sectionKey === 'about.overview') {
    if (!cfg.title) cfg.title = 'Tổng quan doanh nghiệp';
    if (!cfg.paragraphs || !Array.isArray(cfg.paragraphs) || cfg.paragraphs.length === 0) {
      cfg.paragraphs = [
        'Công ty Cổ phần Công nghệ và Tư vấn CIC tiền thân là Trung tâm tin học thuộc Bộ Xây dựng thành lập vào ngày 27/11/1990, bắt đầu hoạt động với chức năng là cơ quan tham mưu tin học thuộc Bộ Xây dựng nhằm phục vụ yêu cầu ứng dụng và phát triển Công nghệ thông tin trong ngành.',
        'Hiện nay, chúng tôi là thành viên của VC Group, tổ hợp hàng đầu về tư vấn xây dựng, thiết bị và công nghệ tại Việt Nam.',
        'Sau hơn 35 năm phát triển, CIC đã xây dựng được đội ngũ quản lý vững vàng cùng tập thể nhân viên có trình độ chuyên môn cao, sáng tạo và tận tâm; cung cấp sản phẩm phần mềm, thiết bị và dịch vụ công nghệ có tính ứng dụng cao cho ngành Xây dựng.',
      ];
    }
    if (!cfg.videoUrl) cfg.videoUrl = 'https://www.youtube.com/watch?v=hdLFK_09-tU?start=448';
  }
  if (sectionKey === 'about.timeline') {
    if (!cfg.badge) cfg.badge = 'Hành trình 35 năm';
    if (!cfg.title) cfg.title = 'Tiến trình phát triển';
    if (!cfg.description) {
      cfg.description =
        'Chặng đường vươn lên trở thành một trong những đơn vị tiên phong trong lĩnh vực công nghệ và tư vấn xây dựng tại Việt Nam.';
    }
    if (!cfg.milestones || !Array.isArray(cfg.milestones) || cfg.milestones.length === 0) {
      cfg.milestones = deepClone(getLegacyAboutPageContent().timeline.milestones);
    }
  }
  if (sectionKey === 'about.strategy') {
    if (!cfg.title) cfg.title = 'Định hướng chiến lược';
    if (!cfg.subtitle) cfg.subtitle = 'Tầm nhìn kiến tạo giá trị công nghệ bền vững';
    if (!cfg.imageId) cfg.imageId = '/35nam_cic_1.JPG';
    if (!cfg.mission) cfg.mission = 'Đưa công nghệ tiên tiến vào thực tiễn ngành xây dựng.';
    if (!cfg.vision) cfg.vision = 'Trở thành doanh nghiệp công nghệ chuyên sâu hàng đầu.';
    if (!cfg.coreValues || !Array.isArray(cfg.coreValues) || cfg.coreValues.length === 0) {
      cfg.coreValues = deepClone(getLegacyAboutPageContent().strategy.coreValues);
    }
  }
  if (sectionKey === 'about.offerings') {
    if (!cfg.title) cfg.title = 'SẢN PHẨM VÀ DỊCH VỤ CUNG CẤP';
    if (!cfg.subtitle) cfg.subtitle = 'Khẳng định năng lực qua các giải pháp công nghệ cốt lõi';
    if (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0) {
      cfg.items = getDefaultAboutOfferings('vi');
    }
  }
  if (sectionKey === 'about.awards') {
    if (!cfg.title) cfg.title = 'Thành tựu & Giải thưởng';
    if (!cfg.subtitle) cfg.subtitle = 'Minh chứng cho nỗ lực không ngừng nghỉ';
    if (!cfg.description) {
      cfg.description =
        'Hơn 35 năm phát triển, CIC vinh dự nhận nhiều bằng khen, cúp và giải thưởng uy tín từ các cơ quan Nhà nước và hiệp hội chuyên ngành – tiêu biểu như Huân chương Lao động hạng Ba, Bằng khen của Thủ tướng Chính phủ, cùng các giải thưởng công nghệ danh giá như Sao Khuê, Sao Vàng Đất Việt và Vifotec.';
    }
    if (cfg.syncWithHome === undefined) cfg.syncWithHome = true;
    if (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0) {
      cfg.items = deepClone(getLegacyHomePageContent().awards?.items ?? []);
    }
  }
  if (sectionKey === 'about.partners') {
    if (!cfg.title) cfg.title = 'Đối tác chiến lược & Khách hàng tiêu biểu';
    if (!cfg.subtitle) cfg.subtitle = 'Hợp tác cùng các tập đoàn công nghệ hàng đầu thế giới';
    if (!cfg.description) {
      cfg.description =
        'Với mạng lưới khách hàng rộng khắp trên cả nước, CIC hiện là đối tác tin cậy của hơn 1.000 khách hàng tại Việt Nam và là đối tác chính thức của nhiều hãng công nghệ hàng đầu thế giới.';
    }
    if (cfg.syncWithHome === undefined) cfg.syncWithHome = true;
    if (!cfg.galleryImages || !Array.isArray(cfg.galleryImages) || cfg.galleryImages.length === 0) {
      cfg.galleryImages = defaultGalleryImages;
    }
    if (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0) {
      cfg.items = deepClone(getLegacyHomePageContent().partners?.items ?? []);
    }
  }
  if (sectionKey === 'about.organization') {
    if (!cfg.title) cfg.title = 'Cơ cấu tổ chức';
    if (!cfg.subtitle) cfg.subtitle = 'Sơ đồ cơ cấu tổ chức chuyên nghiệp và hiệu quả';
  }
  if (sectionKey === 'about.capacity') {
    if (!cfg.title) cfg.title = 'Tiềm lực vững vàng, vươn tầm quốc tế';
    if (!cfg.description) {
      cfg.description =
        'Trải qua hành trình hơn 35 năm phát triển, CIC không ngừng khẳng định vị thế dẫn đầu trong việc cung cấp các giải pháp công nghệ tiên tiến.';
    }
    if (!cfg.metrics || !Array.isArray(cfg.metrics) || cfg.metrics.length === 0) {
      cfg.metrics = deepClone(getLegacyAboutCapacityContent().metrics);
    }
  }
  if (sectionKey === 'about.experience') {
    if (!cfg.title) cfg.title = 'Năng lực & Kinh nghiệm';
    if (!cfg.items || !Array.isArray(cfg.items) || cfg.items.length === 0) {
      cfg.items = defaultExperienceItems;
    }
  }
  if (sectionKey === 'about.contact_cta') {
    if (!cfg.title) cfg.title = 'Hồ sơ năng lực (Profile)';
    if (!cfg.ctaLabel) cfg.ctaLabel = 'Hồ sơ năng lực (Profile)';
    if (!cfg.ctaUrl) cfg.ctaUrl = '/flipbook/ho-so-nang-luc';
  }
  return cfg;
}

function mapRevisionToBuilderVersion(
  rev: StaticPageRevisionDetail,
  fallbackName: string
): PageBuilderVersion {
  return {
    revisionId: rev.id,
    version: rev.versionNumber,
    status: rev.state,
    updatedAt: rev.createdAt,
    publishedAt: rev.publishedAt ?? undefined,
    seo: {
      title: rev.seoTitle?.trim() || `${fallbackName} | CIC Technology`,
      description: rev.seoDescription || '',
    },
    sections: rev.sections.map((s): PageBuilderSection => {
      const refMap = new Map<PageBuilderEntityType, string[]>();
      s.references?.forEach((r) => {
        const type = r.entityType as PageBuilderEntityType;
        const list = refMap.get(type) ?? [];
        list.push(r.entityId);
        refMap.set(type, list);
      });
      const defaultRefsBySection: Record<string, { entityType: PageBuilderEntityType; defaultIds: string[] }> = {
        'home.projects': { entityType: 'project', defaultIds: ['1', '2', '3'] },
        'home.events': { entityType: 'event', defaultIds: ['46', '43', '41', '42', '40'] },
        'home.news': { entityType: 'news', defaultIds: ['1719', '1718', '1717', '1716'] },
      };
      const def = defaultRefsBySection[s.sectionKey];
      if (def && (!refMap.has(def.entityType) || refMap.get(def.entityType)!.length === 0)) {
        refMap.set(def.entityType, def.defaultIds);
      }
      const cfg = enrichSectionConfig(s.sectionKey, s.config as any);
      const refSources = (cfg._referenceSources || {}) as Record<string, any>;
      const references: PageBuilderReference[] = Array.from(refMap.entries()).map(([entityType, entityIds]) => {
        const isFeatured = cfg.referenceSource?.mode === 'auto_featured' || cfg.referenceSource?.mode === 'featured';
        const defaultSource = isFeatured ? cfg.referenceSource : { mode: 'featured', limit: entityIds.length };
        return {
          entityType,
          entityIds,
          source: refSources[entityType] ?? defaultSource,
        };
      });
      return {
        id: s.id,
        sectionKey: s.sectionKey,
        sectionType: s.sectionType,
        position: s.position,
        visible: typeof cfg._visible === 'boolean' ? cfg._visible : true,
        config: cfg as any,
        references: references.length > 0 ? references : undefined,
      };
    }),
  };
}

/** Maps StaticPageFullDetail from server to PageBuilderPage for PageBuilderEditor */
function toPageBuilderPage(detail: StaticPageFullDetail): PageBuilderPage {
  const publishedVersionNumber = detail.published?.versionNumber ?? 0;
  return {
    id: detail.id,
    code: detail.code,
    name: detail.name,
    slug: detail.slug,
    pageType: detail.pageType,
    templateKey: detail.templateKey,
    systemDefined: detail.systemDefined,
    draft: mapRevisionToBuilderVersion(detail.draft, detail.name),
    published: detail.published
      ? mapRevisionToBuilderVersion(detail.published, detail.name)
      : {
          version: 0,
          status: 'published',
          updatedAt: detail.updatedAt,
          seo: { title: detail.name, description: '' },
          sections: [],
        },
    history: detail.history
      ?.filter((h) => h.versionNumber !== publishedVersionNumber)
      .map((h) => ({
        revisionId: h.id,
        version: h.versionNumber,
        status: h.state as any,
        updatedAt: h.createdAt,
        publishedAt: h.publishedAt ?? undefined,
        seo: { title: '', description: '' },
        sections: [],
      })),
  };
}

/** Maps PageBuilderPage from editor back to SaveDraftInput for server action */
function toSaveDraftInput(page: PageBuilderPage): SaveDraftInput {
  return {
    seo: {
      title: page.draft.seo.title,
      description: page.draft.seo.description,
    },
    sections: page.draft.sections.map((sec, idx) => {
      const config = { ...sec.config } as Record<string, unknown>;
      config._visible = sec.visible !== false;
      if (sec.references && sec.references.length > 0) {
        const refSources: Record<string, any> = {};
        sec.references.forEach((ref) => {
          if (ref.source) refSources[ref.entityType] = ref.source;
        });
        if (Object.keys(refSources).length > 0) {
          config._referenceSources = refSources;
        }
      }
      return {
        sectionKey: sec.sectionKey,
        sectionType: sec.sectionType,
        position: sec.position || idx + 1,
        config,
        references: sec.references?.flatMap((ref) =>
          ref.entityIds.map((id, p) => ({
            entityType: ref.entityType,
            entityId: id,
            position: p + 1,
          }))
        ),
      };
    }),
  };
}

export function StaticPagesScreen({ pagesByLocale, capabilities }: StaticPagesScreenProps) {
  const router = useRouter();
  const globalWorkspaceLocale = useCmsWorkspaceLocale();
  const [builderLocale, setBuilderLocale] = useState<CmsLocale>(globalWorkspaceLocale);

  const [pagesMap, setPagesMap] = useState<Record<'vi' | 'en', CmsStaticPageListItem[]>>(() => ({
    vi: pagesByLocale.vi ?? [],
    en: pagesByLocale.en ?? [],
  }));
  const [editingPage, setEditingPage] = useState<PageBuilderPage | null>(null);
  const activeLocale: CmsLocale = editingPage ? builderLocale : globalWorkspaceLocale;
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSyncingLocale, setIsSyncingLocale] = useState(false);
  const [localeSyncSeq, setLocaleSyncSeq] = useState(0);
  const [previewPage, setPreviewPage] = useState<PageBuilderPage | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'has_draft' | 'published'>('all');
  const { toast } = useCmsToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isPending, startTransition] = useTransition();
  const [entityOptions, setEntityOptions] = useState<PageBuilderEntityOption[]>([]);
  const [mediaImages, setMediaImages] = useState<CmsMediaPickerItem[]>([]);
  const [showGuide, setShowGuide] = useState(false);
  const [inlineSeoState, setInlineSeoState] = useState<{
    page: CmsStaticPageListItem;
    seo: PageInlineSeoValues;
    saving: boolean;
  } | null>(null);

  // Sync list state when server props refresh
  useEffect(() => {
    setPagesMap({
      vi: pagesByLocale.vi ?? [],
      en: pagesByLocale.en ?? [],
    });
    setCurrentPage(1);
  }, [pagesByLocale]);

  useEffect(() => {
    if (!editingPage) {
      setBuilderLocale(globalWorkspaceLocale);
    }
  }, [globalWorkspaceLocale, editingPage]);

  // Load real DB entities & Media Library items for active locale
  useEffect(() => {
    let cancelled = false;
    getPageBuilderEntityOptionsAction(activeLocale)
      .then((res) => {
        if (cancelled) return;
        if (res.success && Array.isArray(res.data)) {
          setEntityOptions(res.data);
        }
      })
      .catch((err) => {
        console.error('Failed to load DB entity options for page builder:', err);
      });

    getMediaPickerItemsAction(activeLocale)
      .then((items) => {
        if (!cancelled) setMediaImages(items);
      })
      .catch(() => {
        if (!cancelled) setMediaImages([]);
      });

    return () => {
      cancelled = true;
    };
  }, [activeLocale]);

  const pages = pagesMap[globalWorkspaceLocale] ?? [];

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (type === 'error') {
      toast.error(message);
    } else {
      toast.success(message);
    }
  };

  const filteredPages = useMemo(() => {
    return pages.filter((page) => {
      const normalized = query.trim().toLowerCase();
      const matchesQuery =
        !normalized ||
        page.name.toLowerCase().includes(normalized) ||
        page.slug.toLowerCase().includes(normalized) ||
        page.code.toLowerCase().includes(normalized);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published'
          ? page.published.version > 0
          : page.draft.version > page.published.version);
      return matchesQuery && matchesStatus;
    });
  }, [pages, query, statusFilter]);

  const paginatedPages = useMemo(() => {
    return filteredPages.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  }, [filteredPages, currentPage, pageSize]);

  const suggestedSlug = useMemo(() => {
    const base = shortSlug(newPageName) || 'trang-noi-dung';
    if (!pages.some((page) => page.slug === `/${base}`)) return base;
    let suffix = 2;
    while (pages.some((page) => page.slug === `/${base}-${suffix}`)) suffix += 1;
    return `${base}-${suffix}`;
  }, [newPageName, pages]);

  const handleEdit = async (pageListItem: CmsStaticPageListItem, targetLocale = globalWorkspaceLocale) => {
    setIsLoadingDetail(true);
    try {
      const [res, optionsRes] = await Promise.all([
        getCmsPageDetailAction(Number(pageListItem.id)),
        getPageBuilderEntityOptionsAction(targetLocale),
      ]);
      if (!res.success || !res.data) {
        showToast(res.error ?? 'Không thể tải dữ liệu trang.', 'error');
        return;
      }
      if (optionsRes.success && Array.isArray(optionsRes.data)) {
        setEntityOptions(optionsRes.data);
      }
      const editorPage = toPageBuilderPage(res.data as StaticPageFullDetail);
      setBuilderLocale(targetLocale);
      setEditingPage(editorPage);
    } catch {
      showToast('Lỗi khi tải chi tiết trang.', 'error');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleOpenInlineSeo = (pageListItem: CmsStaticPageListItem) => {
    if (inlineSeoState?.page.id === pageListItem.id) {
      setInlineSeoState(null);
      return;
    }
    setInlineSeoState({
      page: pageListItem,
      seo: {
        title: pageListItem.draft.seoTitle?.trim() || `${pageListItem.name} | CIC Technology`,
        description: pageListItem.draft.seoDescription || '',
      },
      saving: false,
    });
  };

  const handleSaveInlineSeo = async () => {
    if (!inlineSeoState) return;
    setInlineSeoState((curr) => (curr ? { ...curr, saving: true } : null));
    try {
      const nextSeo = {
        title: inlineSeoState.seo.title.trim() || `${inlineSeoState.page.name} | CIC Technology`,
        description: inlineSeoState.seo.description,
      };
      const res = await savePageSeoAction(Number(inlineSeoState.page.id), nextSeo);
      if (!res.success || !res.data) {
        showToast(res.error ?? 'Không thể lưu cấu hình SEO.', 'error');
        return;
      }
      const newVersion = res.data.versionNumber;
      const nowIso = new Date().toISOString();
      setPagesMap((current) => ({
        ...current,
        [globalWorkspaceLocale]: current[globalWorkspaceLocale].map((p) =>
          p.id === inlineSeoState.page.id
            ? {
                ...p,
                draft: {
                  ...p.draft,
                  version: newVersion,
                  updatedAt: nowIso,
                  seoTitle: nextSeo.title,
                  seoDescription: nextSeo.description,
                },
              }
            : p
        ),
      }));
      showToast('Đã lưu cấu hình SEO vào bản nháp.');
      setInlineSeoState(null);
    } catch (err: any) {
      showToast(err?.message || 'Có lỗi xảy ra khi lưu cấu hình SEO.', 'error');
    } finally {
      setInlineSeoState((curr) => (curr ? { ...curr, saving: false } : null));
    }
  };

  const handleSaveDraft = async (
    nextPage: PageBuilderPage,
    localeForUpdate: CmsLocale = builderLocale
  ): Promise<void> => {
    try {
      const input = toSaveDraftInput(nextPage);
      const res = await savePageDraftAction(Number(nextPage.id), input);
      if (!res.success || !res.data) {
        showToast(res.error ?? 'Lỗi lưu bản nháp.', 'error');
        return;
      }
      const newVersion = res.data.versionNumber;
      const nowIso = new Date().toISOString();
      const updatedPage: PageBuilderPage = {
        ...nextPage,
        draft: {
          ...nextPage.draft,
          version: newVersion,
          status: 'draft',
          updatedAt: nowIso,
        },
      };
      if (editingPage?.id === nextPage.id) {
        setEditingPage(updatedPage);
      }
      setPagesMap((current) => ({
        ...current,
        [localeForUpdate]: current[localeForUpdate].map((p) =>
          p.id === nextPage.id
            ? {
                ...p,
                draft: {
                  ...p.draft,
                  version: newVersion,
                  updatedAt: nowIso,
                },
              }
            : p
        ),
      }));
      showToast('Đã lưu bản nháp. Website công khai chưa thay đổi.');
    } catch (err: any) {
      showToast(err?.message || 'Có lỗi xảy ra khi lưu bản nháp.', 'error');
    }
  };

  const handlePublish = async (
    nextPage: PageBuilderPage,
    options?: { syncToEn?: boolean }
  ): Promise<void> => {
    try {
      const input = toSaveDraftInput(nextPage);
      const saveRes = await savePageDraftAction(Number(nextPage.id), input);
      if (!saveRes.success) {
        showToast(saveRes.error ?? 'Lỗi lưu trước khi xuất bản.', 'error');
        return;
      }

      const pubRes = await publishPageAction(Number(nextPage.id));
      if (!pubRes.success || !pubRes.data) {
        showToast(pubRes.error ?? 'Lỗi xuất bản trang.', 'error');
        return;
      }

      const newVersion = pubRes.data.versionNumber;
      const nowIso = new Date().toISOString();
      const updatedPage: PageBuilderPage = {
        ...nextPage,
        draft: {
          ...nextPage.draft,
          version: newVersion,
          updatedAt: nowIso,
        },
        published: {
          ...JSON.parse(JSON.stringify(nextPage.draft)),
          version: newVersion,
          status: 'published',
          publishedAt: nowIso,
          updatedAt: nowIso,
        },
      };
      setEditingPage(updatedPage);
      setPagesMap((current) => ({
        ...current,
        [builderLocale]: current[builderLocale].map((p) =>
          p.id === nextPage.id
            ? {
                ...p,
                draft: {
                  ...p.draft,
                  version: newVersion,
                  updatedAt: nowIso,
                },
                published: {
                  ...p.published,
                  version: newVersion,
                  publishedAt: nowIso,
                },
              }
            : p
        ),
      }));

      if (options?.syncToEn && builderLocale === 'vi' && nextPage.pageType !== 'legal') {
        const syncRes = await syncPageLocaleStructureAction(Number(nextPage.id), 'en', {
          publishIfClean: true,
        });
        if (syncRes.success && syncRes.data) {
          const syncData = syncRes.data;
          setPagesMap((current) => ({
            ...current,
            en: current.en.map((p) =>
              p.id === syncData.targetPageId
                ? {
                    ...p,
                    draft: {
                      ...p.draft,
                      version: syncData.targetDraftVersion,
                      updatedAt: nowIso,
                    },
                    published:
                      syncData.publishedTarget && syncData.targetPublishedVersion
                        ? {
                            ...p.published,
                            version: syncData.targetPublishedVersion,
                            publishedAt: nowIso,
                          }
                        : p.published,
                  }
                : p
            ),
          }));

          if (!syncData.stats.hasChanges) {
            showToast(
              `Đã xuất bản "${nextPage.name}". Bản EN vốn đã khớp ảnh & bố cục với bản VI.`
            );
          } else if (syncData.publishedTarget) {
            showToast(
              `Đã xuất bản "${nextPage.name}" và tự động cập nhật ${syncData.stats.sectionsUpdated} khu vực sang bản EN (đã giữ nguyên chữ tiếng Anh).`
            );
          } else {
            const count = syncData.stats.untranslatedItems.length;
            showToast(
              `Đã xuất bản "${nextPage.name}". Đã lưu ảnh & bố cục vào Bản nháp EN (${count} mục mới cần dịch tiếng Anh trước khi xuất bản /en).`
            );
          }
          return;
        }

        showToast(
          `Đã xuất bản "${nextPage.name}", nhưng đồng bộ sang bản EN gặp lỗi: ${syncRes.error ?? 'Không xác định'}.`,
          'error'
        );
        return;
      }

      const publicPath =
        builderLocale === 'en'
          ? `/en${nextPage.slug === '/' ? '' : nextPage.slug}`
          : nextPage.slug;
      showToast(`Đã xuất bản thành công! Link công khai: https://www.cic.com.vn${publicPath}`);
    } catch (err: any) {
      showToast(err?.message || 'Có lỗi xảy ra khi xuất bản trang.', 'error');
    }
  };

  const handleSyncEnFromVi = async (): Promise<void> => {
    if (!editingPage || builderLocale !== 'en' || editingPage.pageType === 'legal') return;
    const viCounterpart = (pagesMap.vi ?? []).find(
      (p) => p.code === editingPage.code || p.slug === editingPage.slug
    );
    if (!viCounterpart) {
      showToast(`Không tìm thấy bản gốc VI cho trang "${editingPage.name}".`, 'error');
      return;
    }

    setIsSyncingLocale(true);
    try {
      const syncRes = await syncPageLocaleStructureAction(Number(viCounterpart.id), 'en', {
        publishIfClean: false,
      });
      if (!syncRes.success || !syncRes.data) {
        showToast(syncRes.error ?? 'Không thể đồng bộ từ bản VI.', 'error');
        return;
      }

      const syncData = syncRes.data;
      if (syncData.stats.hasChanges) {
        const detailRes = await getCmsPageDetailAction(Number(editingPage.id));
        if (detailRes.success && detailRes.data) {
          setEditingPage(toPageBuilderPage(detailRes.data as StaticPageFullDetail));
          setLocaleSyncSeq((n) => n + 1);
        }
        const nowIso = new Date().toISOString();
        setPagesMap((current) => ({
          ...current,
          en: current.en.map((p) =>
            p.id === syncData.targetPageId
              ? {
                  ...p,
                  draft: {
                    ...p.draft,
                    version: syncData.targetDraftVersion,
                    updatedAt: nowIso,
                  },
                }
              : p
          ),
        }));
      }

      if (!syncData.stats.hasChanges) {
        showToast('Bản EN hiện đã khớp hoàn toàn với ảnh & bố cục từ bản VI.');
      } else {
        const untranslatedCount = syncData.stats.untranslatedItems.length;
        const extraNote =
          untranslatedCount > 0
            ? ` Có ${untranslatedCount} mục mới thêm cần dịch tiếng Anh trước khi xuất bản.`
            : ' Toàn bộ chữ tiếng Anh hiện có đã được giữ nguyên.';
        showToast(
          `Đã đồng bộ ${syncData.stats.sectionsUpdated} khu vực (${syncData.stats.imagesUpdated} ảnh) từ VI vào Bản nháp EN.${extraNote}`
        );
      }
    } catch (err: any) {
      showToast(err?.message || 'Có lỗi xảy ra khi đồng bộ từ bản VI.', 'error');
    } finally {
      setIsSyncingLocale(false);
    }
  };

  const handleRestoreRevision = async (
    pageId: string,
    pageName: string,
    version: PageBuilderVersion
  ): Promise<PageBuilderVersion | null> => {
    if (!version.revisionId) {
      showToast('Không tìm thấy mã định danh phiên bản để khôi phục.', 'error');
      return null;
    }
    const res = await getCmsPageRevisionAction(Number(pageId), Number(version.revisionId));
    if (!res.success || !res.data) {
      showToast(res.error ?? 'Không thể tải nội dung phiên bản lịch sử.', 'error');
      return null;
    }
    showToast(`Đã nạp Phiên bản v${version.version} vào Bản nháp. Bấm "Lưu nháp" để ghi nhận.`);
    return mapRevisionToBuilderVersion(res.data, pageName);
  };

  const handleSwitchBuilderLocale = async (targetLocale: CmsLocale) => {
    if (!editingPage) return;
    const counterpart = (pagesMap[targetLocale] ?? []).find(
      (p) => p.code === editingPage.code || p.slug === editingPage.slug
    );
    if (!counterpart) {
      showToast(
        `Trang "${editingPage.name}" hiện chưa có bản tương ứng ở ngôn ngữ ${targetLocale.toUpperCase()}.`,
        'error'
      );
      return;
    }
    await handleEdit(counterpart, targetLocale);
    showToast(`Đã chuyển sang biên tập bản ${targetLocale.toUpperCase()} của trang "${counterpart.name}".`);
  };

  const handleCreateLegal = () => {
    if (!capabilities.createLegal) {
      showToast('Bạn không có quyền tạo trang nội dung.', 'error');
      return;
    }
    const name = newPageName.trim();
    const slug = `/${suggestedSlug}`;
    if (!name) return;

    startTransition(async () => {
      const res = await createLegalPageAction({
        workspace: globalWorkspaceLocale,
        name,
        slug,
      });

      if (!res.success || !res.data) {
        showToast(res.error ?? 'Không thể tạo trang mới.', 'error');
        return;
      }

      setCreateOpen(false);
      setNewPageName('');
      router.refresh();
      showToast(`Đã tạo trang "${name}" (Draft). Bắt đầu biên tập nội dung.`);

      const detailRes = await getCmsPageDetailAction(Number(res.data.id));
      if (detailRes.success && detailRes.data) {
        const editorPage = toPageBuilderPage(detailRes.data as StaticPageFullDetail);
        setBuilderLocale(globalWorkspaceLocale);
        setEditingPage(editorPage);
      }
    });
  };

  // If in Page Builder view
  if (editingPage) {
    const counterpartLocale: CmsLocale = builderLocale === 'vi' ? 'en' : 'vi';
    const hasCounterpart = (pagesMap[counterpartLocale] ?? []).some(
      (p) => p.code === editingPage.code || p.slug === editingPage.slug
    );

    return (
      <>
        {isLoadingDetail && <LoadingOverlay message="Đang chuyển ngôn ngữ trang..." />}
        <PageBuilderEditor
          key={`${editingPage.id}-${builderLocale}-${editingPage.draft.version}-${editingPage.published.version}-${localeSyncSeq}`}
          workspaceLocale={builderLocale}
          hasAvailableCounterpartLocale={hasCounterpart}
          onSwitchLocale={handleSwitchBuilderLocale}
          onSyncFromSourceLocale={
            builderLocale === 'en' && hasCounterpart && editingPage.pageType !== 'legal'
              ? handleSyncEnFromVi
              : undefined
          }
          isSyncingLocale={isSyncingLocale}
          page={editingPage}
          entityOptions={entityOptions}
          mediaImages={mediaImages}
          onBack={() => setEditingPage(null)}
          onSaveDraft={(nextPage) => handleSaveDraft(nextPage, builderLocale)}
          onPreview={setPreviewPage}
          onPublish={handlePublish}
          onRestoreRevision={(version) =>
            handleRestoreRevision(editingPage.id, editingPage.name, version)
          }
        />
        <PageBuilderPreviewModal
          page={previewPage}
          entityOptions={entityOptions}
          workspaceLocale={activeLocale}
          onClose={() => setPreviewPage(null)}
        />
      </>
    );
  }

  const counterpartLocale: CmsLocale = globalWorkspaceLocale === 'vi' ? 'en' : 'vi';
  const counterpartPages = pagesMap[counterpartLocale] ?? [];

  return (
    <div className="space-y-4">
      {isLoadingDetail && <LoadingOverlay message="Đang mở trình chỉnh sửa trang..." />}

      <PageDirectoryListView
        workspaceLocale={globalWorkspaceLocale}
        pages={pages}
        counterpartPages={counterpartPages}
        filteredPages={paginatedPages}
        query={query}
        onQueryChange={(val) => {
          setQuery(val);
          setCurrentPage(1);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setCurrentPage(1);
        }}
        showGuide={showGuide}
        onToggleGuide={() => setShowGuide((v) => !v)}
        isRefreshing={isPending}
        onRefresh={() => {
          startTransition(() => {
            router.refresh();
          });
          showToast('Đã làm mới danh sách trang.');
        }}
        canCreateLegal={capabilities.createLegal}
        onOpenCreateModal={() => setCreateOpen(true)}
        inlineSeoState={inlineSeoState}
        onToggleInlineSeo={(p) => handleOpenInlineSeo(p)}
        onChangeInlineSeo={(patch) =>
          setInlineSeoState((curr) => (curr ? { ...curr, seo: { ...curr.seo, ...patch } } : null))
        }
        onSaveInlineSeo={() => void handleSaveInlineSeo()}
        onCloseInlineSeo={() => setInlineSeoState(null)}
        onEditPage={(p, loc) => void handleEdit(p, loc ?? globalWorkspaceLocale)}
      />

      {filteredPages.length > pageSize && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <CmsPagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalCount={filteredPages.length}
            itemLabel="Page"
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      )}

      <PageBuilderPreviewModal
        page={previewPage}
        entityOptions={entityOptions}
        workspaceLocale={activeLocale}
        onClose={() => setPreviewPage(null)}
      />

      {createOpen && (
        <CreatePageModal
          name={newPageName}
          slug={suggestedSlug}
          isSubmitting={isPending}
          onNameChange={setNewPageName}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreateLegal}
        />
      )}
    </div>
  );
}

function LoadingOverlay({ message }: { message: string }) {
  const overlay = (
    <div className="fixed inset-0 z-[9999] !m-0 flex h-dvh w-screen items-center justify-center bg-slate-950/45 backdrop-blur-xs">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-800 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
        {message}
      </div>
    </div>
  );
  if (typeof document === 'undefined') return overlay;
  return createPortal(overlay, document.body);
}

function CreatePageModal({
  name,
  slug,
  isSubmitting,
  onNameChange,
  onClose,
  onCreate,
}: {
  name: string;
  slug: string;
  isSubmitting: boolean;
  onNameChange: (value: string) => void;
  onClose: () => void;
  onCreate: () => void;
}) {
  const modal = (
    <div
      className="fixed inset-0 z-[9990] !m-0 flex h-dvh w-screen items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo trang nội dung"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Tạo trang nội dung</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Dùng cùng thiết kế chuẩn với Chính sách bảo mật và Điều khoản sử dụng (CKEditor 5 đầy đủ).
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Tên trang *</span>
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              placeholder="Ví dụ: Quy chế hoạt động"
            />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Đường dẫn tự động
            </p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
              /{slug}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Nếu đã tồn tại, hệ thống tự thêm hậu tố ngắn như -2, -3.
            </p>
          </div>

          <div className="break-all rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-300">
            <span className="font-bold">Link sau khi xuất bản:</span> https://www.cic.com.vn/{slug}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <CmsButton variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </CmsButton>
          <CmsButton onClick={onCreate} disabled={!name.trim() || isSubmitting}>
            {isSubmitting ? 'Đang tạo...' : 'Tạo bản nháp'}
          </CmsButton>
        </div>
      </div>
    </div>
  );
  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}
