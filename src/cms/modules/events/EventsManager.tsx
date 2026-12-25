import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import {
  Plus,
  Trash2,
  Search,
  Filter,
  Edit,
  Eye,
  EyeOff,
  Calendar,
  MapPin,
  Clock,
  CheckSquare,
  Square,
  Sparkles,
  Star,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Tag,
  CalendarDays,
  Sliders,
  ExternalLink,
  CheckCircle,
  RotateCcw,
  ListOrdered,
} from 'lucide-react';
import { EventItem, EditorialStatus } from './types';
import type { CmsLocale } from '../../data/CmsDataSource';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import type { EventsModuleData } from '../../data/EditorialContentDataSource';
import { EventsFormView } from './EventsFormView';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { EventPreviewModal } from './EventPreviewModal';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { FEATURED_CONTENT_LIMITS, EVENT_SPOTLIGHT_SLOT_LABELS } from '../featuredContentPolicy';
import {
  CmsFeaturedOrderModal,
  type CmsUnifiedOrderSavePayload,
} from '../../components/ui/CmsFeaturedOrderModal';
import { toggleQuickPinInLists } from '../../components/ui/cmsFeaturedReorderHelpers';
import { useRouter } from 'next/navigation';
import {
  getCmsEventContentAction,
  saveEventAction,
  saveEventsUnifiedOrderAction,
  setEventsPublishedAction,
  trashEventAction,
  trashEventsAction,
} from '@/features/events/server/actions';

interface ColumnVisibility {
  title: boolean;
  time_event: boolean;
  place: boolean;
  editorial_status: boolean;
  progress_status: boolean;
  is_hot: boolean;
  ordering: boolean;
  created_time: boolean;
}

// Helper to format date string to "dd/mm/yyyy HH:mm" deterministically across server (UTC) and client timezones
const eventDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatEventDateTime(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const parts = eventDateFormatter.formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
  } catch {
    return dateStr;
  }
}

interface EventsManagerProps {
  workspaceLocale: CmsLocale;
  data?: EventsModuleData;
  capabilities?: { create: boolean; edit: boolean; delete: boolean };
}

type EventProgressStatus = 'upcoming' | 'ongoing' | 'ended';

function getEventProgressStatus(event: EventItem): EventProgressStatus {
  const startsAt = new Date(event.time_event).getTime();
  const endsAt = new Date(event.end_time).getTime();
  const now = Date.now();
  if (!Number.isFinite(startsAt) || now < startsAt) return 'upcoming';
  if (Number.isFinite(endsAt) && now < endsAt) return 'ongoing';
  return 'ended';
}

export const EventsManager: React.FC<EventsManagerProps> = ({
  workspaceLocale,
  data,
  capabilities = { create: true, edit: true, delete: true },
}) => {
  const router = useRouter();
  const dict = getCmsDictionary(workspaceLocale);
  // Main Data States
  const [events, setEvents] = useState<EventItem[]>(() =>
    (data?.events ?? []).map((item) => ({
      ...item,
      editorial_status: item.editorial_status === 'published' ? 'published' : 'draft',
      activity_logs: item.activity_logs?.map((log) => ({
        ...log,
        previous_editorial_status: log.previous_editorial_status === 'published' ? 'published' : 'draft',
        new_editorial_status: log.new_editorial_status === 'published' ? 'published' : 'draft',
      })),
    })),
  );
  useEffect(() => {
    if (!data?.events) return;
    loadedContentIdsRef.current.clear();
    setEvents(
      data.events.map((item) => ({
        ...item,
        editorial_status: item.editorial_status === 'published' ? 'published' : 'draft',
        activity_logs: item.activity_logs?.map((log) => ({
          ...log,
          previous_editorial_status: log.previous_editorial_status === 'published' ? 'published' : 'draft',
          new_editorial_status: log.new_editorial_status === 'published' ? 'published' : 'draft',
        })),
      }))
    );
  }, [data?.events]);

  // Form View & Modal Mode States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<EventItem | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const loadedContentIdsRef = useRef<Set<string>>(new Set());

  // Auxiliary Modals & Drawers States
  const [previewEvent, setPreviewEvent] = useState<EventItem | null>(null);

  // Table Column Visibility & Density Config
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>({
    title: true,
    time_event: true,
    place: true,
    editorial_status: true,
    progress_status: true,
    is_hot: true,
    ordering: true,
    created_time: false,
  });
  const [density, setDensity] = useState<'normal' | 'compact'>('normal');

  // Filter States (Dual Statuses)
  const [searchTitle, setSearchTitle] = useState('');
  const [editorialFilter, setEditorialFilter] = useState<string>('all');
  const [eventStatusFilter, setEventStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requestedFilter = new URLSearchParams(window.location.search).get('progress');
    if (requestedFilter === 'upcoming' || requestedFilter === 'ongoing' || requestedFilter === 'ended') {
      setEventStatusFilter(requestedFilter);
    }
  }, []);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Multi-Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Delete State
  const [trashTargets, setTrashTargets] = useState<EventItem[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { showToast } = useCmsToast();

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

  const [isFeaturedModalOpen, setIsFeaturedModalOpen] = useState(false);
  const [quickPinEventId, setQuickPinEventId] = useState<string | null>(null);
  const [isSavingFeatured, setIsSavingFeatured] = useState(false);

  const orderedFeaturedIds = useMemo(
    () =>
      events
        .filter((ev) => (ev.editorial_status === 'published' || ev.published) && ev.is_hot)
        .sort((a, b) => (a.ordering || 50) - (b.ordering || 50))
        .slice(0, FEATURED_CONTENT_LIMITS.event)
        .map((ev) => ev.id),
    [events]
  );

  const featuredRankById = useMemo(
    () => new Map(orderedFeaturedIds.map((id, idx) => [id, idx + 1])),
    [orderedFeaturedIds]
  );

  const orderedNonFeaturedIds = useMemo(() => {
    const pinnedSet = new Set(orderedFeaturedIds);
    return events
      .filter((ev) => (ev.editorial_status === 'published' || ev.published) && !pinnedSet.has(ev.id))
      .sort((a, b) => {
        const aOrd = (a.ordering ?? 50) >= 100 ? (a.ordering ?? 50) : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? (b.ordering ?? 50) : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return String(b.time_event || '').localeCompare(String(a.time_event || ''));
      })
      .map((ev) => ev.id);
  }, [events, orderedFeaturedIds]);

  // Filtered Events (Featured #1..#5 first, then Normal by ordering / time_event DESC)
  const filteredEvents = useMemo(() => {
    return events
      .filter((ev) => {
        const matchesTitle = ev.title.toLowerCase().includes(searchTitle.toLowerCase().trim());
        const currentEditorial = ev.editorial_status || (ev.published ? 'published' : 'draft');
        const currentEventStatus = getEventProgressStatus(ev);

        const matchesEditorial = editorialFilter === 'all' || currentEditorial === editorialFilter;
        const matchesEventStatus = eventStatusFilter === 'all' || currentEventStatus === eventStatusFilter;

        return matchesTitle && matchesEditorial && matchesEventStatus;
      })
      .sort((a, b) => {
        const rankA = featuredRankById.get(a.id);
        const rankB = featuredRankById.get(b.id);
        if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
        if (rankA !== undefined) return -1;
        if (rankB !== undefined) return 1;
        const aOrd = (a.ordering ?? 50) >= 100 ? (a.ordering ?? 50) : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? (b.ordering ?? 50) : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return String(b.time_event || '').localeCompare(String(a.time_event || ''));
      });
  }, [events, searchTitle, editorialFilter, eventStatusFilter, featuredRankById]);
  const paginatedEvents = filteredEvents.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageIds = paginatedEvents.map((ev) => ev.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const hasSomePageSelected = pageIds.some((id) => selectedIds.includes(id)) && !allPageSelected;

  // Selection Checkbox Logic
  const handleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  // Toggle Single Row Editorial Status directly from table
  const handleTogglePublished = async (id: string) => {
    if (!capabilities.edit) {
      showToast('Bạn không có quyền chỉnh sửa sự kiện.');
      return;
    }
    const target = events.find((item) => item.id === id);
    if (!target) return;
    const nextPublished = !target.published;
    const ok = await persist(setEventsPublishedAction(workspaceLocale, [Number(id)], nextPublished));
    if (!ok) return;
    showToast(`Đã ${nextPublished ? 'xuất bản' : 'chuyển sang bản nháp'} sự kiện "${target.title}"`);
    router.refresh();
  };

  const applyLocalEventsOrder = (
    nextPinnedIds: string[],
    nextNonFeaturedIds: string[],
    nonFeaturedChanged: boolean
  ) => {
    const pinnedRank = new Map(nextPinnedIds.map((id, idx) => [id, idx + 1]));
    const normalRank = new Map(nextNonFeaturedIds.map((id, idx) => [id, 100 + idx]));
    setEvents((prev) =>
      prev.map((ev) => {
        const pRank = pinnedRank.get(ev.id);
        if (pRank !== undefined) {
          return { ...ev, is_hot: true, show_in_home: true, ordering: pRank };
        }
        const nRank = normalRank.get(ev.id);
        if (nonFeaturedChanged && nRank !== undefined) {
          return { ...ev, is_hot: false, show_in_home: false, ordering: nRank };
        }
        if (ev.is_hot || ev.show_in_home) {
          return {
            ...ev,
            is_hot: false,
            show_in_home: false,
            ordering: (ev.ordering ?? 50) < 50 ? 50 : ev.ordering,
          };
        }
        return ev;
      })
    );
  };

  const handleSaveAllOrder = async ({
    pinnedIds,
    nonFeaturedIds,
    nonFeaturedChanged,
  }: CmsUnifiedOrderSavePayload) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền chỉnh sửa sự kiện.');
    setIsSavingFeatured(true);
    try {
      await saveEventsUnifiedOrderAction({
        pinnedIds,
        nonFeaturedIds,
        nonFeaturedChanged,
      });
      applyLocalEventsOrder(pinnedIds, nonFeaturedIds, nonFeaturedChanged);
      setIsFeaturedModalOpen(false);
      setQuickPinEventId(null);
      showToast('Đã lưu danh sách và thứ tự Sự kiện Nổi bật & Nhóm Thường thành công!');
      router.refresh();
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể lưu thứ tự sự kiện.'));
    } finally {
      setIsSavingFeatured(false);
    }
  };

  const handleToggleFeatured = async (id: string) => {
    if (!capabilities.edit) {
      showToast('Bạn không có quyền chỉnh sửa sự kiện.');
      return;
    }
    const target = events.find((item) => item.id === id);
    if (!target) return;
    const isPub = target.editorial_status === 'published' || target.published;
    if (!isPub) {
      showToast('Chỉ ghim được sự kiện Đã xuất bản.');
      return;
    }
    const next = toggleQuickPinInLists({
      pinnedIds: orderedFeaturedIds,
      nonFeaturedIds: orderedNonFeaturedIds,
      targetId: id,
      maxSlots: FEATURED_CONTENT_LIMITS.event,
    });
    try {
      await saveEventsUnifiedOrderAction({
        pinnedIds: next.pinnedIds,
        nonFeaturedIds: next.nonFeaturedIds,
        nonFeaturedChanged: false,
      });
      applyLocalEventsOrder(next.pinnedIds, next.nonFeaturedIds, false);
      showToast(
        next.wasPinned
          ? `Đã gỡ sự kiện "${target.title}" khỏi Sự kiện Nổi bật.`
          : `Đã ghim sự kiện "${target.title}" lên vị trí #1 Sự kiện Tâm điểm!`
      );
      router.refresh();
    } catch (err) {
      showToast(sanitizeCmsErrorMessage(err, 'Không thể cập nhật Sự kiện Nổi bật.'));
    }
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Batch Operations
  const handleBatchChangeEditorialStatus = async (status: EditorialStatus) => {
    if (selectedIds.length === 0) return;
    if (!capabilities.edit) {
      showToast('Bạn không có quyền cập nhật trạng thái sự kiện.');
      return;
    }
    const ids = selectedIds.map(Number);
    const ok = await persist(setEventsPublishedAction(workspaceLocale, ids, status === 'published'));
    if (!ok) return;
    showToast(`Đã đổi trạng thái nội dung ${selectedIds.length} sự kiện sang "${status === 'published' ? 'Xuất bản' : 'Bản nháp'}"`);
    setSelectedIds([]);
    router.refresh();
  };

  const handleOpenBatchDelete = () => {
    if (!capabilities.delete) {
      showToast('Bạn không có quyền xóa sự kiện.');
      return;
    }
    const targets = events.filter((e) => selectedIds.includes(e.id));
    if (targets.length > 0) {
      setTrashTargets(targets);
    }
  };

  const handleOpenSingleDelete = (ev: EventItem) => {
    if (!capabilities.delete) {
      showToast('Bạn không có quyền xóa sự kiện.');
      return;
    }
    setTrashTargets([ev]);
  };

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    if (!capabilities.delete) {
      showToast('Bạn không có quyền xóa sự kiện.');
      return;
    }
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((item) => Number(item.id));
      await persist(trashEventsAction(workspaceLocale, ids), 'Không thể chuyển sự kiện vào Thùng rác.');
      showToast(
        trashTargets.length === 1
          ? `Đã chuyển sự kiện "${trashTargets[0].title}" vào Thùng rác!`
          : `Đã chuyển ${trashTargets.length} sự kiện vào Thùng rác!`
      );
      setEvents((prev) => prev.filter((item) => !ids.includes(Number(item.id))));
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(Number(id))));
      setTrashTargets(null);
      router.refresh();
    } catch {
      // Toast notification already shown in persist
    } finally {
      setIsDeleting(false);
    }
  };

  // Open Edit / Create Form
  const handleCreateNew = () => {
    if (!capabilities.create) {
      showToast('Bạn không có quyền tạo sự kiện.');
      return;
    }
    setEventToEdit(null);
    setIsFormOpen(true);
  };

  const hydrateEventContent = async (ev: EventItem): Promise<EventItem> => {
    if (
      loadedContentIdsRef.current.has(ev.id) ||
      Boolean(ev.content && ev.content.trim()) ||
      Boolean(ev.content_en && ev.content_en.trim())
    ) {
      loadedContentIdsRef.current.add(ev.id);
      return ev;
    }
    setLoadingDetailId(ev.id);
    try {
      const detail = await getCmsEventContentAction(ev.id);
      if (!detail) return ev;
      loadedContentIdsRef.current.add(ev.id);
      const nextContent =
        workspaceLocale === 'en' && detail.content_en.trim() ? detail.content_en : detail.content;
      const enriched: EventItem = {
        ...ev,
        content: nextContent,
        content_en: detail.content_en,
      };
      setEvents((prev) => prev.map((item) => (item.id === ev.id ? enriched : item)));
      return enriched;
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể tải nội dung chi tiết sự kiện.'));
      return ev;
    } finally {
      setLoadingDetailId((prev) => (prev === ev.id ? null : prev));
    }
  };

  const handleEdit = async (ev: EventItem) => {
    if (!capabilities.edit) {
      showToast('Bạn không có quyền chỉnh sửa sự kiện.');
      return;
    }
    if (loadingDetailId === ev.id) return;
    const enriched = await hydrateEventContent(ev);
    setEventToEdit(enriched);
    setIsFormOpen(true);
  };

  const handlePreview = async (ev: EventItem) => {
    if (loadingDetailId === ev.id) return;
    const enriched = await hydrateEventContent(ev);
    setPreviewEvent(enriched);
  };

  // Save Form Handler
  const handleSaveEvent = async (formData: Partial<EventItem>) => {
    const isEdit = Boolean(eventToEdit?.id);
    if (isEdit ? !capabilities.edit : !capabilities.create) {
      showToast('Bạn không có quyền lưu sự kiện.');
      throw new Error('Bạn không có quyền lưu sự kiện.');
    }
    let savedResult: { id: string } | undefined;
    try {
      savedResult = await saveEventAction(workspaceLocale, isEdit ? Number(eventToEdit?.id) : null, {
        title: formData.title || '',
        alias: formData.alias || '',
        chuDe: formData.chu_de || '',
        place: formData.place || '',
        timeEvent: formData.time_event || '',
        endTime: formData.end_time || '',
        specificTime: formData.specific_time || '',
        linkDangky: formData.link_dangky || '',
        summary: formData.summary || '',
        content: formData.content || '',
        image: formData.image || '',
        tags: Array.isArray(formData.tags) ? formData.tags : [],
        published: formData.published ?? false,
        isHot: formData.is_hot ?? false,
        showInHomepage: formData.show_in_home ?? false,
        ordering: formData.ordering ?? 1,
        seoTitle: formData.seo_title || '',
        seoKeyword: formData.seo_keyword || '',
        seoDescription: formData.seo_description || '',
        tawkTo: formData.tawk_to || '',
        productsRelated: formData.products_related || [],
        newsRelated: formData.news_related || [],
        eventRelated: formData.event_related || [],
        title_en: formData.title_en || '',
        alias_en: formData.alias_en || '',
        chu_de_en: formData.chu_de_en || '',
        place_en: formData.place_en || '',
        summary_en: formData.summary_en || '',
        content_en: formData.content_en || '',
        seo_title_en: formData.seo_title_en || '',
        seo_keyword_en: formData.seo_keyword_en || '',
        seo_description_en: formData.seo_description_en || '',
      });
    } catch (error) {
      const sanitized = sanitizeCmsErrorMessage(error, 'Không thể lưu sự kiện.');
      showToast(sanitized);
      throw new Error(sanitized);
    }
    const savedId = String(savedResult?.id ?? eventToEdit?.id ?? '');
    if (savedId) {
      loadedContentIdsRef.current.add(savedId);
      setEventToEdit((prev) => ({
        ...(prev ?? ({} as EventItem)),
        ...formData,
        id: savedId,
        editorial_status: formData.published ? 'published' : 'draft',
      }));
    }
    showToast(
      formData.published
        ? isEdit
          ? `Đã lưu và xuất bản sự kiện "${formData.title}"!`
          : `Đã tạo và xuất bản sự kiện "${formData.title}"!`
        : isEdit
        ? `Đã lưu bản nháp sự kiện "${formData.title}"!`
        : `Đã tạo bản nháp sự kiện "${formData.title}"!`
    );
    router.refresh();
  };

  // Editorial status badge helper
  const renderEditorialBadge = (status?: EditorialStatus) => {
    switch (status) {
      case 'published':
        return <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[10px] rounded-lg border border-emerald-500/20">Xuất bản</span>;
      default:
        return <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold text-[10px] rounded-lg">Bản nháp</span>;
    }
  };

  // Event progress status badge helper
  const renderEventStatusBadge = (status?: EventProgressStatus) => {
    switch (status) {
      case 'ongoing':
        return <span className="px-2 py-0.5 bg-emerald-600 text-white font-bold text-[10px] rounded-lg">Đang diễn ra</span>;
      case 'ended':
        return <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[10px] rounded-lg">Kết thúc</span>;
      default:
        return <span className="px-2 py-0.5 bg-orange-600 text-white font-bold text-[10px] rounded-lg">Sắp diễn ra</span>;
    }
  };

  return (
    <div className="space-y-5">
      {isFormOpen ? (
        <>
          <EventsFormView
            eventToEdit={eventToEdit}
            locale={workspaceLocale}
            relatedEvents={data?.events ?? []}
            relatedArticles={data?.relatedArticles ?? []}
            relatedProducts={data?.relatedProducts ?? []}
            mediaImages={data?.mediaImages ?? []}
            featuredCount={orderedFeaturedIds.filter((id) => id !== eventToEdit?.id).length}
            onSave={handleSaveEvent}
            onOpenPreview={setPreviewEvent}
            onMessage={showToast}
            onCancel={() => {
              setIsFormOpen(false);
              setEventToEdit(null);
            }}
            onOpenFeaturedModal={() => {
              setQuickPinEventId(eventToEdit?.id ?? null);
              setIsFeaturedModalOpen(true);
            }}
          />
        </>
      ) : (
        <>
          {/* HEADER CARD */}
      <CmsPageHeader
        icon={<CalendarDays />}
        title={dict.modules.events.title}
        description={dict.modules.events.description}
        meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{events.length} {dict.modules.events.itemUnit}</span>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setQuickPinEventId(null);
                setIsFeaturedModalOpen(true);
              }}
              className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ListOrdered className="h-4 w-4 text-orange-600" />
              <span>
                Quản lý Thứ tự &amp; Nổi bật ({orderedFeaturedIds.length}/{FEATURED_CONTENT_LIMITS.event})
              </span>
            </button>
            <CmsButton
              onClick={handleCreateNew}
              disabled={!capabilities.create}
              variant="primary"
              size="sm"
              leadingIcon={<Plus />}
            >
              {dict.modules.events.createButton}
            </CmsButton>
          </div>
        }
      />

      {/* TOOLBAR (Search, Filters & Dual Status Controls) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search input */}
          <div className="md:col-span-4 relative flex items-center">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder={dict.modules.events.searchPlaceholder}
              value={searchTitle}
              onChange={(e) => { setSearchTitle(e.target.value); setCurrentPage(1); }}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            />
          </div>

          {/* Dual Status Filter 1: Editorial */}
          <div className="md:col-span-3">
            <select
              value={editorialFilter}
              onChange={(e) => { setEditorialFilter(e.target.value); setCurrentPage(1); }}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            >
              <option value="all">{dict.modules.events.editorialAll}</option>
              <option value="draft">{dict.modules.events.editorialDraft}</option>
              <option value="published">{dict.modules.events.editorialPublished}</option>
            </select>
          </div>

          {/* Dual Status Filter 2: Event Progress */}
          <div className="md:col-span-4">
            <select
              value={eventStatusFilter}
              onChange={(e) => { setEventStatusFilter(e.target.value); setCurrentPage(1); }}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            >
              <option value="all">{dict.modules.events.progressAll}</option>
              <option value="upcoming">{dict.modules.events.progressUpcoming}</option>
              <option value="ongoing">{dict.modules.events.progressOngoing}</option>
              <option value="ended">{dict.modules.events.progressEnded}</option>
            </select>
          </div>
          <div className="flex justify-end md:col-span-1"><button type="button" disabled={!searchTitle && editorialFilter === 'all' && eventStatusFilter === 'all'} onClick={() => { setSearchTitle(''); setEditorialFilter('all'); setEventStatusFilter('all'); setCurrentPage(1); }} className="flex h-9 w-24 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-800"><RotateCcw className="h-3.5 w-3.5" />{dict.common.reset}</button></div>
        </div>

        <CmsBulkActionBar selectedCount={selectedIds.length} itemLabel={dict.modules.events.itemUnit} onClear={() => setSelectedIds([])} actions={[
          { label: dict.common.publish, onClick: () => handleBatchChangeEditorialStatus('published'), icon: Eye, variant: 'primary' },
          { label: dict.common.delete, onClick: handleOpenBatchDelete, icon: Trash2, variant: 'danger' },
        ]} />
      </div>

      {/* TABLE DATA LIST (Zero Horizontal Scroll - No Thumbnails) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="cms-data-table text-left w-full">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-3 w-10 text-center">
                  <CmsSelectionCheckbox checked={allPageSelected} indeterminate={hasSomePageSelected} onChange={handleSelectAll} label={dict.common.selectAll} />
                </th>
                <th className="py-3 px-3">Sự kiện / Hội thảo</th>
                <th className="py-3 px-3 hidden md:table-cell">Thời gian & Địa điểm</th>
                <th className="py-3 px-3 w-44 hidden sm:table-cell">Trạng thái & Tiến độ</th>
                <th className="py-3 px-3 w-36 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredEvents.length > 0 ? (
                paginatedEvents.map((ev) => {
                  const isSelected = selectedIds.includes(ev.id);
                  const hasEn = Boolean(ev.title_en && ev.title_en.trim());
                  return (
                    <tr
                      key={ev.id}
                      className="group transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-3 text-center align-middle">
                        <CmsSelectionCheckbox checked={isSelected} onChange={() => handleSelectOne(ev.id)} label={`Chọn sự kiện ${ev.title}`} />
                      </td>

                      {/* Col 1: Stacked Event Title + Slug + Featured (No Thumbnail) */}
                      <td className="py-3 px-3 align-middle">
                        <div className="min-w-0 max-w-[280px] xl:max-w-[380px] space-y-1">
                          <button
                            type="button"
                            onClick={() => void handleEdit(ev)}
                            className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer text-left line-clamp-2 leading-snug block"
                          >
                            {ev.title}
                          </button>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 flex-wrap">
                            <span className="font-mono truncate max-w-[160px] xl:max-w-[220px]">/{ev.alias}</span>
                            {featuredRankById.has(ev.id) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickPinEventId(ev.id);
                                  setIsFeaturedModalOpen(true);
                                }}
                                title={`Bấm để mở danh sách sắp xếp thứ tự Sự kiện Nổi bật (#1 → #${FEATURED_CONTENT_LIMITS.event})`}
                                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-orange-400 transition-colors cursor-pointer"
                              >
                                ★ Nổi bật #{featuredRankById.get(ev.id)}
                                {featuredRankById.get(ev.id) === 1 ? ' (Tâm điểm)' : ''}
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Col 2: Stacked Time & Place */}
                      <td className="py-3 px-3 align-middle hidden md:table-cell">
                        <div className="min-w-0 max-w-[220px] xl:max-w-[280px] space-y-1">
                          <div className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {formatEventDateTime(ev.time_event)}
                            {ev.end_time ? ` → ${formatEventDateTime(ev.end_time)}` : ''}
                          </div>
                          <div
                            className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                            title={ev.place || 'Chưa cập nhật địa điểm'}
                          >
                            {ev.place || 'Trực tuyến / Chưa cập nhật địa điểm'}
                          </div>
                        </div>
                      </td>

                      {/* Col 3: Stacked Editorial Status + Progress + EN state */}
                      <td className="py-3 px-3 align-middle whitespace-nowrap hidden sm:table-cell">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {renderEditorialBadge(ev.editorial_status || (ev.published ? 'published' : 'draft'))}
                            {renderEventStatusBadge(getEventProgressStatus(ev))}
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

                      {/* Col 4: Compact Action buttons */}
                      <td className="py-3 px-3 text-right align-middle whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={!(ev.editorial_status === 'published' || ev.published)}
                            onClick={() => void handleToggleFeatured(ev.id)}
                            aria-pressed={featuredRankById.has(ev.id)}
                            title={
                              !(ev.editorial_status === 'published' || ev.published)
                                ? 'Chỉ ghim được sự kiện Đã xuất bản'
                                : featuredRankById.has(ev.id)
                                ? 'Đang ghim Nổi bật — Bấm để bỏ ghim ngay'
                                : 'Bấm để ghim sự kiện lên vị trí Nổi bật'
                            }
                            className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              featuredRankById.has(ev.id)
                                ? 'border-orange-300 bg-orange-50 text-orange-600 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300'
                                : 'border-slate-200 bg-white text-slate-400 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${featuredRankById.has(ev.id) ? 'fill-current' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleEdit(ev)}
                            disabled={loadingDetailId === ev.id}
                            className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 hover:text-orange-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {loadingDetailId === ev.id ? '...' : 'Sửa'}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handlePreview(ev)}
                            disabled={loadingDetailId === ev.id}
                            className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
                            title="Xem trước giao diện sự kiện"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenSingleDelete(ev)}
                            className="h-7 w-7 rounded-lg border border-transparent hover:border-red-200 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                            title="Xóa sự kiện"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50 text-slate-400" />
                    <p className="text-xs font-medium">Không tìm thấy sự kiện nào phù hợp.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <CmsPagination currentPage={currentPage} pageSize={pageSize} totalCount={filteredEvents.length} itemLabel="sự kiện" onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </div>
        </>
      )}

      <EventPreviewModal
        isOpen={Boolean(previewEvent)}
        event={previewEvent}
        allEvents={events}
        relatedProducts={data?.relatedProducts ?? []}
        onClose={() => setPreviewEvent(null)}
      />

      {/* CmsTrashConfirmDialog */}
      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="sự kiện"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.title || `Sự kiện #${item.id}`,
          sublabel: item.alias ? `/${item.alias}` : undefined,
        }))}
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsFeaturedOrderModal
        open={isFeaturedModalOpen}
        title="Quản lý & Sắp xếp Sự kiện Nổi bật"
        description={`Ghim tối đa ${FEATURED_CONTENT_LIMITS.event} Sự kiện Nổi bật (#1 → #${FEATURED_CONTENT_LIMITS.event}): vị trí #1 làm Sự kiện Tâm điểm đầu trang (/events) & thẻ lớn Trang chủ; #2–#${FEATURED_CONTENT_LIMITS.event} hiển thị tại các thẻ Sự kiện nổi bật phụ ngoài Trang chủ.`}
        maxSlots={FEATURED_CONTENT_LIMITS.event}
        slotLabels={EVENT_SPOTLIGHT_SLOT_LABELS}
        items={
          isFeaturedModalOpen
            ? events.map((ev) => ({
                id: ev.id,
                title: ev.title,
                subtitle: ev.place || `/${ev.alias}`,
                badge: formatEventDateTime(ev.time_event).slice(0, 10),
                published:
                  ev.editorial_status === 'published' || Boolean(ev.published),
              }))
            : []
        }
        initialPinnedIds={orderedFeaturedIds}
        initialNonFeaturedIds={orderedNonFeaturedIds}
        nonFeaturedDescription="Kéo thả hoặc bấm Đầu / ↑ ↓ để sắp xếp nhóm Sự kiện thường bên dưới."
        quickPinItemId={quickPinEventId}
        isSaving={isSavingFeatured}
        onClose={() => {
          setIsFeaturedModalOpen(false);
          setQuickPinEventId(null);
        }}
        onSaveAll={handleSaveAllOrder}
      />
    </div>
  );
};
