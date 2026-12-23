import React, { useState, useMemo, useEffect } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsDependencyModal } from '@/cms/components/dependencies/CmsDependencyModal';
import { useCmsDeleteWithDependencies } from '@/cms/components/dependencies/useCmsDeleteWithDependencies';
import {
  Layers,
  Plus,
  Search,
  Filter,
  CheckSquare,
  Square,
  Eye,
  Edit,
  Trash2,
  RotateCcw,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Globe,
  AlertCircle,
  FileCheck,
  Send,
  UserCheck,
  Sparkles,
  Link2,
  Inbox,
  ShieldCheck,
  CheckCircle2,
  GitCommit,
  History,
  X,
  Image as ImageIcon,
  Star,
  ListOrdered,
  FolderKanban,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DEFAULT_SERVICES_PAGE_CONFIG,
  getServiceDomainLabel,
  SERVICE_DOMAINS,
  type ServiceDomainKey,
  type ServiceDomainOption,
  type ServicesPageConfigBilingual,
} from '@/features/services/domain/serviceCatalogContract';
import { ServicePageConfigModal, type ServiceConfigTab } from './ServicePageConfigModal';
import { ServiceItem, EditorialStatus } from './types';
import type { CmsLocale } from '../../data/CmsDataSource';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import type { ServicesModuleData } from '../../data/EditorialContentDataSource';
import { ServiceFormView } from './ServiceFormView';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { ServicePreviewModal } from './ServicePreviewModal';
import { FEATURED_CONTENT_LIMITS, SERVICE_SPOTLIGHT_SLOT_LABELS } from '../featuredContentPolicy';
import {
  CmsFeaturedOrderModal,
  type CmsUnifiedOrderSavePayload,
} from '../../components/ui/CmsFeaturedOrderModal';
import { toggleQuickPinInLists } from '../../components/ui/cmsFeaturedReorderHelpers';
import {
  saveServiceAction,
  saveServicesUnifiedOrderAction,
  setServicesPublishedAction,
  trashServiceAction,
  trashServicesAction,
} from '@/features/services/server/actions';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { useRouter } from 'next/navigation';

interface ServicesManagerProps {
  workspaceLocale: CmsLocale;
  data?: ServicesModuleData;
  capabilities?: { create: boolean; edit: boolean; delete: boolean };
}

const editorialStatusLabels: Record<EditorialStatus, string> = {
  draft: 'Bản nháp',
  published: 'Đã xuất bản',
};

export const ServicesManager: React.FC<ServicesManagerProps> = ({
  workspaceLocale,
  data,
  capabilities = { create: true, edit: true, delete: true },
}) => {
  const router = useRouter();
  const dict = getCmsDictionary(workspaceLocale);
  const [services, setServices] = useState<ServiceItem[]>(() =>
    (data?.services ?? []).map((item) => ({
      ...item,
      editorial_status: item.editorial_status === 'published' ? 'published' : 'draft',
    }))
  );
  useEffect(() => {
    if (!data?.services) return;
    setServices(
      data.services.map((item) => ({
        ...item,
        editorial_status: item.editorial_status === 'published' ? 'published' : 'draft',
      }))
    );
  }, [data?.services]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSearch = new URLSearchParams(window.location.search).get('search');
    if (initialSearch) setSearchTerm(initialSearch);
  }, []);
  const [filterEditorialStatus, setFilterEditorialStatus] = useState<string>('all');
  const [filterDomain, setFilterDomain] = useState<'all' | ServiceDomainKey>('all');
  const [pageConfig, setPageConfig] = useState<ServicesPageConfigBilingual>(
    () => data?.pageConfig ?? DEFAULT_SERVICES_PAGE_CONFIG,
  );
  const [pageConfigTab, setPageConfigTab] = useState<ServiceConfigTab | null>(null);

  useEffect(() => {
    if (data?.pageConfig) {
      setPageConfig(data.pageConfig);
    }
  }, [data?.pageConfig]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Edit / Form Mode
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  // Modals
  const [previewService, setPreviewService] = useState<ServiceItem | null>(null);

  const [trashTargets, setTrashTargets] = useState<ServiceItem[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { showToast } = useCmsToast();

  const serviceDependency = useCmsDeleteWithDependencies({
    entityType: 'service',
    locale: workspaceLocale,
    onProceedDelete: async (target) => {
      const found = services.find((s) => s.id === target.id);
      if (found) setTrashTargets([found]);
    },
    onDependenciesMutated: () => {
      router.refresh();
    },
  });

  const persist = async (operation: Promise<unknown>, fallbackMsg = 'Thao tác không thành công.'): Promise<boolean> => {
    try {
      await operation;
      return true;
    } catch (error) {
      const sanitized = sanitizeCmsErrorMessage(error, fallbackMsg);
      showToast(sanitized);
      throw new Error(sanitized);
    }
  };

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    if (!capabilities.delete) {
      showToast('Bạn không có quyền xóa dịch vụ.');
      return;
    }
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((item) => item.id);
      if (ids.length === 1) {
        await persist(trashServiceAction(workspaceLocale, ids[0]), 'Không thể chuyển dịch vụ vào Thùng rác.');
        showToast(`Đã chuyển dịch vụ "${trashTargets[0].title}" vào Thùng rác!`);
      } else {
        await persist(trashServicesAction(workspaceLocale, ids), 'Không thể chuyển các dịch vụ vào Thùng rác.');
        showToast(`Đã di chuyển ${ids.length} dịch vụ vào Thùng rác!`);
      }
      setServices((prev) => prev.filter((item) => !ids.includes(item.id)));
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      setTrashTargets(null);
      router.refresh();
    } catch {
      // Handled and toasted in persist
    } finally {
      setIsDeleting(false);
    }
  };


  const [isFeaturedModalOpen, setIsFeaturedModalOpen] = useState(false);
  const [quickPinServiceId, setQuickPinServiceId] = useState<string | null>(null);
  const [isSavingFeatured, setIsSavingFeatured] = useState(false);

  const availableDomains: readonly ServiceDomainOption[] = useMemo(
    () => (pageConfig.domains?.length ? pageConfig.domains : SERVICE_DOMAINS),
    [pageConfig.domains],
  );

  const domainUsageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const service of services) {
      if (service.is_deleted) continue;
      const key = service.category_key ?? 'construction_bim';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [services]);

  const orderedFeaturedIds = useMemo(
    () =>
      services
        .filter(
          (s) =>
            !s.is_deleted &&
            s.editorial_status === 'published' &&
            s.display_order >= 1 &&
            s.display_order <= FEATURED_CONTENT_LIMITS.service
        )
        .sort((a, b) => a.display_order - b.display_order)
        .slice(0, FEATURED_CONTENT_LIMITS.service)
        .map((s) => s.id),
    [services]
  );

  const featuredRankById = useMemo(
    () => new Map(orderedFeaturedIds.map((id, idx) => [id, idx + 1])),
    [orderedFeaturedIds]
  );

  const orderedNonFeaturedIds = useMemo(() => {
    const pinnedSet = new Set(orderedFeaturedIds);
    return services
      .filter((s) => !s.is_deleted && s.editorial_status === 'published' && !pinnedSet.has(s.id))
      .sort((a, b) => {
        const aOrd = (a.display_order ?? 50) >= 100 ? a.display_order : 999999;
        const bOrd = (b.display_order ?? 50) >= 100 ? b.display_order : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return String(b.updated_at || b.created_at || '').localeCompare(
          String(a.updated_at || a.created_at || '')
        );
      })
      .map((s) => s.id);
  }, [services, orderedFeaturedIds]);

  const applyLocalServicesOrder = (
    nextPinnedIds: string[],
    nextNonFeaturedIds: string[],
    nonFeaturedChanged: boolean
  ) => {
    const pinnedRank = new Map(nextPinnedIds.map((id, idx) => [id, idx + 1]));
    const normalRank = new Map(nextNonFeaturedIds.map((id, idx) => [id, 100 + idx]));
    setServices((prev) =>
      prev.map((s) => {
        const pRank = pinnedRank.get(s.id);
        if (pRank !== undefined) {
          return { ...s, display_order: pRank };
        }
        const nRank = normalRank.get(s.id);
        if (nonFeaturedChanged && nRank !== undefined) {
          return { ...s, display_order: nRank };
        }
        if (s.display_order >= 1 && s.display_order <= FEATURED_CONTENT_LIMITS.service) {
          return { ...s, display_order: 50 };
        }
        return s;
      })
    );
  };

  const handleSaveAllOrder = async ({
    pinnedIds,
    nonFeaturedIds,
    nonFeaturedChanged,
  }: CmsUnifiedOrderSavePayload) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền chỉnh sửa dịch vụ.');
    setIsSavingFeatured(true);
    try {
      await saveServicesUnifiedOrderAction({
        pinnedIds,
        nonFeaturedIds,
        nonFeaturedChanged,
      });
      applyLocalServicesOrder(pinnedIds, nonFeaturedIds, nonFeaturedChanged);
      setIsFeaturedModalOpen(false);
      setQuickPinServiceId(null);
      showToast('Đã lưu danh sách và thứ tự Dịch vụ Trọng tâm & Nhóm Thường thành công!');
      router.refresh();
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể lưu thứ tự dịch vụ.'));
    } finally {
      setIsSavingFeatured(false);
    }
  };

  const handleToggleFeatured = async (id: string) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền chỉnh sửa dịch vụ.');
    const target = services.find((s) => s.id === id);
    if (!target) return;
    if (target.editorial_status !== 'published') {
      showToast('Chỉ ghim được dịch vụ Đã xuất bản.');
      return;
    }
    const next = toggleQuickPinInLists({
      pinnedIds: orderedFeaturedIds,
      nonFeaturedIds: orderedNonFeaturedIds,
      targetId: id,
      maxSlots: FEATURED_CONTENT_LIMITS.service,
    });
    try {
      await saveServicesUnifiedOrderAction({
        pinnedIds: next.pinnedIds,
        nonFeaturedIds: next.nonFeaturedIds,
        nonFeaturedChanged: false,
      });
      applyLocalServicesOrder(next.pinnedIds, next.nonFeaturedIds, false);
      showToast(
        next.wasPinned
          ? `Đã gỡ dịch vụ "${target.title}" khỏi Dịch vụ Trọng tâm.`
          : `Đã ghim dịch vụ "${target.title}" lên vị trí #1 Dịch vụ Trọng tâm!`
      );
      router.refresh();
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể cập nhật Dịch vụ Trọng tâm.'));
    }
  };

  // Filtered Services list
  const filteredServices = useMemo(() => {
    return services
      .filter((item) => {
        if (item.is_deleted) return false;

        if (searchTerm) {
          const term = searchTerm.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(term);
          const matchSummary = item.summary.toLowerCase().includes(term);
          if (!matchTitle && !matchSummary) return false;
        }

        if (filterEditorialStatus !== 'all' && item.editorial_status !== filterEditorialStatus)
          return false;

        if (filterDomain !== 'all' && (item.category_key ?? 'construction_bim') !== filterDomain)
          return false;

        return true;
      })
      .sort((a, b) => {
        const rankA = featuredRankById.get(a.id);
        const rankB = featuredRankById.get(b.id);
        if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
        if (rankA !== undefined) return -1;
        if (rankB !== undefined) return 1;
        const aOrd = (a.display_order ?? 50) >= 100 ? a.display_order : 999999;
        const bOrd = (b.display_order ?? 50) >= 100 ? b.display_order : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return String(b.updated_at || b.created_at || '').localeCompare(
          String(a.updated_at || a.created_at || '')
        );
      });
  }, [
    services,
    searchTerm,
    filterEditorialStatus,
    filterDomain,
    featuredRankById,
  ]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredServices.length / pageSize) || 1;
  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredServices.slice(start, start + pageSize);
  }, [filteredServices, currentPage, pageSize]);
  const pageIds = paginatedServices.map((s) => s.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const hasSomePageSelected = pageIds.some((id) => selectedIds.includes(id)) && !allPageSelected;

  // Bulk selections
  const handleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const isFilterActive = Boolean(searchTerm || filterEditorialStatus !== 'all' || filterDomain !== 'all');

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterEditorialStatus('all');
    setFilterDomain('all');
    setCurrentPage(1);
  };

  // Action Handlers
  const handleCreateNew = () => {
    if (!capabilities.create) {
      showToast('Bạn không có quyền tạo dịch vụ.');
      return;
    }
    const newService: ServiceItem = {
      id: '',
      title: '',
      slug: '',
      summary: '',
      tags: '',
      category_key: availableDomains[0]?.key ?? 'construction_bim',
      description: '',
      thumbnail_url: '',
      meta_title: '',
      meta_description: '',
      meta_keywords: '',
      editorial_status: 'draft',
      display_order: services.length + 1,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
      updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    setEditingService(newService);
  };

  const handleSaveServiceFromForm = async (updated: ServiceItem) => {
    const existingId = editingService?.id || updated.id || null;
    if (existingId ? !capabilities.edit : !capabilities.create) {
      showToast('Bạn không có quyền lưu dịch vụ.');
      return;
    }
    let savedResult: { id: string } | undefined;
    try {
      savedResult = await saveServiceAction(workspaceLocale, existingId, {
        title: updated.title,
        alias: updated.slug,
        summary: updated.summary,
        content: updated.description,
        tags: updated.tags ?? '',
        categoryKey: updated.category_key ?? 'construction_bim',
        image: updated.thumbnail_url,
        seoTitle: updated.meta_title,
        seoKeywords: updated.meta_keywords,
        seoDescription: updated.meta_description,
        published: updated.editorial_status === 'published',
        ordering: updated.display_order,
        relatedProductIds: updated.related_product_ids ?? [],
        layoutMode: updated.layout_mode ?? 'article',
        themeAccent: updated.theme_accent ?? 'orange',
        cardVisualPreset: updated.card_visual_preset ?? 'image',
        landingConfig: updated.landing_config ?? '',
        landingConfigEn: updated.landing_config_en ?? '',
        title_en: updated.title_en ?? '',
        alias_en: updated.alias_en ?? '',
        summary_en: updated.summary_en ?? '',
        content_en: updated.content_en ?? '',
        seo_title_en: updated.seo_title_en ?? '',
        seo_keyword_en: updated.seo_keyword_en ?? '',
        seo_description_en: updated.seo_description_en ?? '',
      });
    } catch (error) {
      const sanitized = sanitizeCmsErrorMessage(error, 'Thao tác không thành công.');
      showToast(sanitized);
      throw new Error(sanitized);
    }

    const savedId = String(savedResult?.id ?? existingId ?? '');
    const savedService: ServiceItem = {
      ...updated,
      id: savedId || updated.id,
      updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    setEditingService((current) =>
      current && (!existingId || current.id === existingId) ? savedService : current
    );
    setServices((prev) => {
      const exists = prev.some((s) => s.id === savedService.id);
      return exists
        ? prev.map((s) => (s.id === savedService.id ? savedService : s))
        : [savedService, ...prev];
    });
    showToast(updated.editorial_status === 'published' ? 'Đã lưu và xuất bản dịch vụ.' : 'Đã lưu bản nháp dịch vụ.');
    router.refresh();
  };

  return (
    <div className="space-y-6 pb-12">
      {editingService ? (
        <>
          <ServiceFormView
            key={editingService.id || 'new'}
            service={editingService}
            locale={workspaceLocale}
            canEdit={capabilities.edit}
            canPublish={capabilities.edit}
            featuredCount={orderedFeaturedIds.filter((id) => id !== editingService.id).length}
            domains={availableDomains}
            onBack={() => setEditingService(null)}
            onSave={handleSaveServiceFromForm}
            productOptions={data?.productOptions ?? []}
            onOpenPreview={(item) => setPreviewService(item)}
            onOpenFeaturedModal={() => {
              setQuickPinServiceId(editingService.id || null);
              setIsFeaturedModalOpen(true);
            }}
          />
        </>
      ) : (
        <>

      {/* Header & Main Actions */}
      <CmsPageHeader
        icon={<Layers />}
        title={dict.modules.services.title}
        description={dict.modules.services.description}
        meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{filteredServices.length} {dict.modules.services.itemUnit}</span>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setPageConfigTab('domains')} className="h-9 px-3.5 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50/70 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/60 text-xs font-bold text-orange-700 dark:text-orange-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors">
              <FolderKanban className="h-4 w-4 text-orange-600" />
              <span>Nhóm dịch vụ ({availableDomains.length})</span>
            </button>
            <button type="button" onClick={() => setPageConfigTab('overview')} className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors">
              <SlidersHorizontal className="h-4 w-4 text-orange-600" />
              <span>Cấu hình trang dịch vụ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickPinServiceId(null);
                setIsFeaturedModalOpen(true);
              }}
              className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ListOrdered className="h-4 w-4 text-orange-600" />
              <span>
                Quản lý Thứ tự &amp; Nổi bật ({orderedFeaturedIds.length}/{FEATURED_CONTENT_LIMITS.service})
              </span>
            </button>
            <CmsButton
              onClick={handleCreateNew}
              disabled={!capabilities.create}
              variant="primary"
              size="sm"
              leadingIcon={<Plus />}
            >
              {dict.modules.services.createButton}
            </CmsButton>
          </div>
        }
      />

      {/* TOOLBAR & FILTERS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Ô Tìm kiếm (Search Box) */}
          <div className="relative flex items-center w-full sm:w-56 lg:w-64 shrink-0">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder={dict.modules.services.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9.5 pl-9 pr-8 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Editorial Status Filter */}
          <div className="min-w-[140px] flex-1 max-w-[200px]">
            <select
              value={filterEditorialStatus}
              onChange={(e) => {
                setFilterEditorialStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9.5 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-colors cursor-pointer truncate"
              title="Lọc theo Trạng thái nội dung"
            >
              <option value="all">{dict.modules.services.statusAll}</option>
              <option value="draft">{dict.modules.services.statusDraft}</option>
              <option value="published">{dict.modules.services.statusPublished}</option>
            </select>
          </div>

          {/* Domain Filter */}
          <div className="min-w-[155px] flex-1 max-w-[210px]">
            <select
              value={filterDomain}
              onChange={(e) => {
                setFilterDomain(e.target.value as 'all' | ServiceDomainKey);
                setCurrentPage(1);
              }}
              className="w-full h-9.5 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-colors cursor-pointer truncate"
              title="Lọc theo Lĩnh vực dịch vụ"
            >
              <option value="all">Tất cả lĩnh vực</option>
              {availableDomains.map((domain) => (
                <option key={domain.key} value={domain.key}>
                  {domain.labelVi}
                </option>
              ))}
            </select>
          </div>

          {/* Cụm nút thao tác bên phải: Đặt lại */}
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <button
              type="button"
              disabled={!isFilterActive}
              onClick={handleResetFilters}
              className={`flex h-9.5 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isFilterActive
                  ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/60 hover:bg-orange-100 dark:hover:bg-orange-900/80 shadow-xs'
                  : 'text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 disabled:cursor-not-allowed disabled:opacity-50'
              }`}
              title="Đặt lại tất cả bộ lọc và tìm kiếm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{dict.common.reset}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Actions Bar if items selected */}
      <CmsBulkActionBar
        selectedCount={selectedIds.length}
        itemLabel={dict.modules.services.itemUnit}
        onClear={() => setSelectedIds([])}
        actions={[
          {
            label: dict.common.publish,
            icon: FileCheck,
            variant: 'primary',
            onClick: async () => {
              if (!capabilities.edit) {
                showToast('Bạn không có quyền cập nhật dịch vụ.');
                return;
              }
              const ok = await persist(setServicesPublishedAction(workspaceLocale, selectedIds, true));
              if (!ok) return;
              showToast(`Đã xuất bản ${selectedIds.length} dịch vụ!`);
              setSelectedIds([]);
              router.refresh();
            },
          },
          {
            label: dict.common.revertDraft,
            icon: RotateCcw,
            onClick: async () => {
              if (!capabilities.edit) {
                showToast('Bạn không có quyền cập nhật dịch vụ.');
                return;
              }
              const ok = await persist(setServicesPublishedAction(workspaceLocale, selectedIds, false));
              if (!ok) return;
              showToast(`Đã chuyển ${selectedIds.length} dịch vụ về Bản nháp!`);
              setSelectedIds([]);
              router.refresh();
            },
          },
          {
            label: dict.common.delete,
            icon: Trash2,
            variant: 'danger',
            onClick: () => {
              if (!capabilities.delete) {
                showToast('Bạn không có quyền xóa dịch vụ.');
                return;
              }
              const targets = services.filter((s) => selectedIds.includes(s.id));
              if (targets.length > 0) {
                setTrashTargets(targets);
              }
            },
          },
        ]}
      />

      {/* Main Full-Width Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="cms-data-table text-left w-full">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="p-3 w-10 text-center">
                  <CmsSelectionCheckbox checked={allPageSelected} indeterminate={hasSomePageSelected} onChange={handleSelectAll} label={dict.common.selectAll} />
                </th>
                <th className="p-3">Dịch vụ & Đường dẫn</th>
                <th className="p-3 hidden md:table-cell">Tóm tắt năng lực</th>
                <th className="p-3 w-36 hidden sm:table-cell">Trạng thái</th>
                <th className="p-3 w-32 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {paginatedServices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400">
                    {dict.modules.services.emptyText}
                  </td>
                </tr>
              ) : (
                paginatedServices.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  const hasEn = Boolean(item.title_en && item.title_en.trim());
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="p-3 text-center align-middle">
                        <CmsSelectionCheckbox checked={isSelected} onChange={() => handleToggleSelect(item.id)} label={`Chọn dịch vụ ${item.title}`} />
                      </td>

                      {/* Col 1: Service Title & Slug (No thumbnail image) */}
                      <td className="p-3 align-middle">
                        <div className="min-w-0 max-w-[260px] xl:max-w-[340px] space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (!capabilities.edit) {
                                setPreviewService(item);
                                return;
                              }
                              setEditingService(item);
                            }}
                            title={item.title}
                            className="font-bold text-slate-900 dark:text-slate-100 hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer text-left line-clamp-1 block"
                          >
                            {item.title}
                          </button>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                                item.layout_mode === 'landing'
                                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {item.layout_mode === 'landing' ? 'Landing Page' : 'Bài viết'}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-orange-50 text-orange-700 border border-orange-200/80 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800 shrink-0">
                              {getServiceDomainLabel(
                                item.category_key ?? availableDomains[0]?.key ?? 'construction_bim',
                                'vi',
                                availableDomains,
                              )}
                            </span>
                            <span className="font-mono truncate max-w-[140px] xl:max-w-[180px]">/{item.slug}</span>
                            {featuredRankById.has(item.id) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickPinServiceId(item.id);
                                  setIsFeaturedModalOpen(true);
                                }}
                                title="Nhấn để quản lý thứ tự Dịch vụ Trọng tâm (#1–#2 là thẻ lớn Bento)"
                                className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-orange-400 cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                ★ Nổi bật #{featuredRankById.get(item.id)}
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Col 2: Summary & Updated Date */}
                      <td className="p-3 align-middle hidden md:table-cell">
                        <div className="min-w-0 max-w-[240px] xl:max-w-[320px] space-y-0.5">
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1" title={item.summary}>
                            {item.summary || 'Chưa có tóm tắt dịch vụ'}
                          </p>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Cập nhật: {(item.updated_at || '').slice(0, 10) || '—'}
                          </div>
                        </div>
                      </td>

                      {/* Col 3: Status & EN translation state */}
                      <td className="p-3 align-middle whitespace-nowrap hidden sm:table-cell">
                        <div className="space-y-1">
                          <div>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                item.editorial_status === 'published'
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                                  : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20'
                              }`}
                            >
                              {editorialStatusLabels[item.editorial_status]}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] pl-1">
                            <span className="text-slate-400">EN:</span>
                            {hasEn ? (
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Đã dịch</span>
                            ) : (
                              <span className="text-slate-400">Chưa dịch</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Col 4: Compact Actions */}
                      <td className="p-3 text-right align-middle whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={!capabilities.edit || item.editorial_status !== 'published'}
                            onClick={() => void handleToggleFeatured(item.id)}
                            aria-pressed={featuredRankById.has(item.id)}
                            title={
                              item.editorial_status !== 'published'
                                ? 'Chỉ ghim được dịch vụ Đã xuất bản'
                                : featuredRankById.has(item.id)
                                ? 'Đang ghim Nổi bật — Bấm để bỏ ghim ngay'
                                : 'Bấm để ghim dịch vụ lên vị trí Trọng tâm Nổi bật'
                            }
                            className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              featuredRankById.has(item.id)
                                ? 'border-orange-300 bg-orange-50 text-orange-600 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300'
                                : 'border-slate-200 bg-white text-slate-400 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800'
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${featuredRankById.has(item.id) ? 'fill-current' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!capabilities.edit) {
                                showToast('Bạn không có quyền chỉnh sửa dịch vụ.');
                                return;
                              }
                              setEditingService(item);
                            }}
                            disabled={!capabilities.edit}
                            className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 hover:text-orange-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                          >
                            Sửa
                          </button>

                          <CmsIconButton
                            onClick={() => setPreviewService(item)}
                            icon={<Eye />}
                            size="sm"
                            aria-label="Xem trước dịch vụ"
                            title="Xem trước"
                          />

                          <CmsIconButton
                            onClick={() => {
                              if (!capabilities.delete) {
                                showToast('Bạn không có quyền xóa dịch vụ.');
                                return;
                              }
                              void serviceDependency.checkAndRequestDelete({
                                id: item.id,
                                label: item.title || `Dịch vụ #${item.id}`,
                              });
                            }}
                            disabled={!capabilities.delete}
                            icon={<Trash2 />}
                            size="sm"
                            variant="danger"
                            aria-label="Xóa dịch vụ"
                            title="Xóa dịch vụ"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer & Pagination */}
        <CmsPagination currentPage={currentPage} pageSize={pageSize} totalCount={filteredServices.length} itemLabel="dịch vụ" pageSizeOptions={[10, 20, 50, 100]} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </div>
        </>
      )}

      {/* Overlays & Modals */}
      <ServicePreviewModal
        isOpen={Boolean(previewService)}
        onClose={() => setPreviewService(null)}
        service={previewService}
        allServices={services}
        productOptions={data?.productOptions ?? []}
      />

      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="dịch vụ"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.title || `Dịch vụ #${item.id}`,
          sublabel: item.slug ? `/${item.slug}` : undefined,
        }))}
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsDependencyModal {...serviceDependency.modalProps} />

      <CmsFeaturedOrderModal
        open={isFeaturedModalOpen}
        title="Quản lý & Sắp xếp thứ tự Dịch vụ"
        description="Vị trí #1–#4 ưu tiên nổi bật trong hệ thống và sắp xếp thứ tự dịch vụ hiển thị trong từng nhóm."
        maxSlots={FEATURED_CONTENT_LIMITS.service}
        slotLabels={SERVICE_SPOTLIGHT_SLOT_LABELS}
        items={
          isFeaturedModalOpen
            ? services
                .filter((s) => !s.is_deleted)
                .map((s) => ({
                  id: s.id,
                  title: s.title,
                  subtitle: s.summary || `/${s.slug}`,
                  badge: `/${s.slug}`,
                  published: s.editorial_status === 'published',
                }))
            : []
        }
        initialPinnedIds={orderedFeaturedIds}
        initialNonFeaturedIds={orderedNonFeaturedIds}
        nonFeaturedDescription="Kéo thả hoặc bấm Đầu / ↑ ↓ để sắp xếp nhóm Dịch vụ thường bên dưới."
        quickPinItemId={quickPinServiceId}
        isSaving={isSavingFeatured}
        onClose={() => {
          setIsFeaturedModalOpen(false);
          setQuickPinServiceId(null);
        }}
        onSaveAll={handleSaveAllOrder}
      />

      <ServicePageConfigModal
        isOpen={pageConfigTab !== null}
        initialTab={pageConfigTab ?? 'overview'}
        initialConfig={pageConfig}
        ctaOptionsByLocale={data?.ctaOptionsByLocale}
        domainUsageCounts={domainUsageCounts}
        canEdit={capabilities.edit}
        onClose={() => setPageConfigTab(null)}
        onSaved={(next) => {
          setPageConfig(next);
          if (filterDomain !== 'all' && !next.domains.some((d) => d.key === filterDomain)) {
            setFilterDomain('all');
          }
          router.refresh();
        }}
      />
    </div>
  );
};
