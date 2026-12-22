import React, { useState, useMemo, useEffect, useTransition } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Newspaper,
  Plus,
  Search,
  Trash2,
  Eye,
  Edit,
  Star,
  Check,
  RotateCcw,
  User,
  AlertTriangle,
  ListOrdered,
} from 'lucide-react';
import { NewsArticle, NewsCategory } from './types';
import type { NewsModuleData } from '../../data/EditorialContentDataSource';
import { NewsFormView } from './NewsFormView';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { ArticlePreviewModal } from './components/ArticlePreviewModal';
import { CategorySpotlightNotice } from './components/CategorySpotlightNotice';
import { isShareholderCategory } from '@/features/news/domain/newsSpotlight';
import {
  buildNewsCategoryTree,
  collectNewsCategoryDescendantIds,
} from '@/features/news-categories/domain/newsCategoryTree';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { CmsDataGridFrame, CmsTableSkeletonRows } from '@/shared/ui/cms';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { NewsCategoryManager } from './NewsCategoryManager';
import { FEATURED_CONTENT_LIMITS, NEWS_SPOTLIGHT_SLOT_LABELS } from '../featuredContentPolicy';
import {
  CmsFeaturedOrderModal,
  type CmsUnifiedOrderSavePayload,
} from '../../components/ui/CmsFeaturedOrderModal';
import { toggleQuickPinInLists } from '../../components/ui/cmsFeaturedReorderHelpers';
import type { CmsLocale } from '../../data/CmsDataSource';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import {
  getNewsDetailFieldsAction,
  saveNewsAction,
  saveNewsUnifiedOrderAction,
  setNewsPublishedAction,
  trashNewsAction,
} from '@/features/news/server/actions';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { formatVietnamScheduleLabel, isNewsScheduled } from '@/features/news/scheduleUtils';

interface NewsManagerProps {
  data?: NewsModuleData;
  workspaceLocale: CmsLocale;
  capabilities?: { create: boolean; edit: boolean; delete: boolean };
}

export const NewsManager: React.FC<NewsManagerProps> = ({ data, workspaceLocale, capabilities = { create:false,edit:false,delete:false } }) => {
  const router = useRouter();
  const dict = getCmsDictionary(workspaceLocale);
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const { showToast } = useCmsToast();

  // Articles State
  const [articles, setArticles] = useState<NewsArticle[]>(data?.articles ?? []);
  const [categories, setCategories] = useState<NewsCategory[]>(data?.categories ?? []);

  useEffect(() => {
    if (data?.articles) setArticles(data.articles);
  }, [data?.articles]);

  useEffect(() => {
    if (data?.categories) setCategories(data.categories);
  }, [data?.categories]);

  // View Mode: 'list' or 'form'
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'categories'>(() =>
    pathname?.startsWith('/cms/news/categories') ? 'categories' : 'list'
  );

  useEffect(() => {
    if (pathname?.startsWith('/cms/news/categories')) {
      setViewMode('categories');
    }
  }, [pathname]);

  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSearch = new URLSearchParams(window.location.search).get('search');
    if (initialSearch) setSearchQuery(initialSearch);
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection for Batch Operations
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Preview Modal & Column Visibility
  const [previewArticle, setPreviewArticle] = useState<NewsArticle | null>(null);
  const columnVisibility = {
    category: true,
    author: true,
    status: true,
    publish_time: true,
    updated_time: true,
    actions: true,
  };

  const categoryTree = useMemo(() => buildNewsCategoryTree(categories), [categories]);

  const selectedCategoryScopeIds = useMemo(
    () =>
      selectedCategory === 'ALL'
        ? null
        : collectNewsCategoryDescendantIds(selectedCategory, categories),
    [selectedCategory, categories],
  );

  // Scope Filtered Articles
  const scopeFilteredArticles = useMemo(() => {
    return articles.filter((item) => !item.in_trash);
  }, [articles]);

  const [isFeaturedModalOpen, setIsFeaturedModalOpen] = useState(false);
  const [quickPinArticleId, setQuickPinArticleId] = useState<string | null>(null);
  const [isSavingFeatured, setIsSavingFeatured] = useState(false);

  const shareholderCategoryIds = useMemo(() => {
    const ids = new Set<string>(['11', '12', '13', '14', '15']);
    for (const c of categories) {
      if (
        isShareholderCategory(c.alias, c.name) ||
        c.parent_id === '11' ||
        ids.has(c.id)
      ) {
        ids.add(c.id);
      }
    }
    return ids;
  }, [categories]);

  const isShareholderArticle = (art: NewsArticle): boolean => {
    if (shareholderCategoryIds.has(art.category_id)) return true;
    const cat = categories.find((c) => c.id === art.category_id);
    return cat ? isShareholderCategory(cat.alias, cat.name) : false;
  };

  const orderedFeaturedIds = useMemo(
    () =>
      scopeFilteredArticles
        .filter((a) => a.published && a.is_hot && !isShareholderArticle(a))
        .sort((a, b) => (a.ordering || 50) - (b.ordering || 50))
        .slice(0, FEATURED_CONTENT_LIMITS.news)
        .map((a) => a.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scopeFilteredArticles, shareholderCategoryIds, categories]
  );

  const featuredRankById = useMemo(
    () => new Map(orderedFeaturedIds.map((id, idx) => [id, idx + 1])),
    [orderedFeaturedIds]
  );

  const orderedNonFeaturedIds = useMemo(() => {
    const pinnedSet = new Set(orderedFeaturedIds);
    return scopeFilteredArticles
      .filter((a) => a.published && !pinnedSet.has(a.id) && !isShareholderArticle(a))
      .sort((a, b) => {
        const aOrd = (a.ordering ?? 50) >= 100 ? a.ordering : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? b.ordering : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        const bTime = String(b.start_time || b.created_time || '');
        const aTime = String(a.start_time || a.created_time || '');
        return bTime > aTime ? 1 : bTime < aTime ? -1 : 0;
      })
      .map((a) => a.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeFilteredArticles, orderedFeaturedIds, shareholderCategoryIds, categories]);

  // Final Filtered List (Featured #1..#5 first, then Normal by ordering / recency)
  const filteredArticles = useMemo(() => {
    return scopeFilteredArticles
      .filter((item) => {
        const matchSearch =
          !searchQuery.trim() ||
          item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
          item.alias.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
          item.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase().trim()));

        const matchCat =
          !selectedCategoryScopeIds || selectedCategoryScopeIds.has(item.category_id);
        const isScheduled = isNewsScheduled(item.published, item.start_time);
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'scheduled'
          ? isScheduled
          : statusFilter === 'published'
          ? item.published && !isScheduled
          : !item.published);

        return matchSearch && matchCat && matchStatus;
      })
      .sort((a, b) => {
        const rankA = featuredRankById.get(a.id);
        const rankB = featuredRankById.get(b.id);
        if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
        if (rankA !== undefined) return -1;
        if (rankB !== undefined) return 1;
        const aOrd = (a.ordering ?? 50) >= 100 ? a.ordering : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? b.ordering : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        const bTime = String(b.start_time || b.created_time || '');
        const aTime = String(a.start_time || a.created_time || '');
        return bTime > aTime ? 1 : bTime < aTime ? -1 : 0;
      });
  }, [scopeFilteredArticles, searchQuery, selectedCategoryScopeIds, statusFilter, featuredRankById]);
  const paginatedArticles = filteredArticles.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageIds = paginatedArticles.map((a) => a.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const [trashTargets, setTrashTargets] = useState<NewsArticle[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Handle Select All on current page
  const handleToggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const applyLocalNewsOrder = (
    nextPinnedIds: string[],
    nextNonFeaturedIds: string[],
    nonFeaturedChanged: boolean
  ) => {
    const pinnedRank = new Map(nextPinnedIds.map((id, idx) => [id, idx + 1]));
    const normalRank = new Map(nextNonFeaturedIds.map((id, idx) => [id, 100 + idx]));
    setArticles((prev) =>
      prev.map((a) => {
        const pRank = pinnedRank.get(a.id);
        if (pRank !== undefined) {
          return {
            ...a,
            is_hot: true,
            show_in_homepage: pRank <= 6,
            ordering: pRank,
          };
        }
        const nRank = normalRank.get(a.id);
        if (nonFeaturedChanged && nRank !== undefined) {
          return {
            ...a,
            is_hot: false,
            show_in_homepage: false,
            ordering: nRank,
          };
        }
        if (a.is_hot || a.show_in_homepage) {
          return {
            ...a,
            is_hot: false,
            show_in_homepage: false,
            ordering: (a.ordering ?? 50) < 50 ? 50 : a.ordering,
          };
        }
        return a;
      })
    );
  };

  const handleSaveAllOrder = async ({
    pinnedIds,
    nonFeaturedIds,
    nonFeaturedChanged,
  }: CmsUnifiedOrderSavePayload) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền cập nhật bài viết.');
    setIsSavingFeatured(true);
    try {
      const res = await saveNewsUnifiedOrderAction({
        pinnedIds,
        nonFeaturedIds,
        nonFeaturedChanged,
      });
      if (!res.ok) {
        throw new Error(res.error);
      }
      applyLocalNewsOrder(pinnedIds, nonFeaturedIds, nonFeaturedChanged);
      setIsFeaturedModalOpen(false);
      setQuickPinArticleId(null);
      showToast('Đã lưu danh sách và thứ tự Tin tức Nổi bật & Nhóm Thường thành công!');
      startTransition(() => { router.refresh(); });
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu thứ tự bài viết.'));
    } finally {
      setIsSavingFeatured(false);
    }
  };

  // Toggle Featured (1-click Star button)
  const handleToggleHot = async (id: string) => {
    if (!capabilities.edit) return showToast('Bạn không có quyền cập nhật bài viết.');
    const target = articles.find((article) => article.id === id);
    if (!target) return;
    if (!target.published) {
      showToast('Chỉ ghim được bài viết Đã xuất bản.');
      return;
    }
    if (isShareholderArticle(target)) {
      showToast('Tài liệu Quan hệ cổ đông hiển thị dạng bảng PDF, không ghim Tin nổi bật.');
      return;
    }
    const next = toggleQuickPinInLists({
      pinnedIds: orderedFeaturedIds,
      nonFeaturedIds: orderedNonFeaturedIds,
      targetId: id,
      maxSlots: FEATURED_CONTENT_LIMITS.news,
    });
    try {
      const res = await saveNewsUnifiedOrderAction({
        pinnedIds: next.pinnedIds,
        nonFeaturedIds: [],
        nonFeaturedChanged: false,
      });
      if (!res.ok) {
        throw new Error(res.error);
      }
      applyLocalNewsOrder(next.pinnedIds, next.nonFeaturedIds, false);
      showToast(
        next.wasPinned
          ? `Đã gỡ bài viết "${target.title}" khỏi Tin Nổi bật.`
          : `Đã ghim bài viết "${target.title}" lên vị trí #1 Tin Tâm điểm!`
      );
      startTransition(() => { router.refresh(); });
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể cập nhật Tin Nổi bật.'));
    }
  };

  // Move to Trash or Permanent Delete
  const handleMoveToTrash = (article: NewsArticle) => {
    if(!capabilities.delete) return showToast('Bạn không có quyền xóa bài viết.');
    setTrashTargets([article]);
  };

  const handleBatchDelete = () => {
    if (!capabilities.delete) return showToast('Bạn không có quyền xóa bài viết.');
    const targets = articles.filter((a) => selectedIds.includes(a.id));
    if (targets.length > 0) {
      setTrashTargets(targets);
    }
  };

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    if (!capabilities.delete) return showToast('Bạn không có quyền xóa bài viết.');
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((item) => item.id);
      for (const id of ids) {
        await trashNewsAction(workspaceLocale, id);
      }
      setArticles((prev) => prev.filter((a) => !ids.includes(a.id)));
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      showToast(
        ids.length === 1
          ? `Đã chuyển bài viết "${trashTargets[0].title}" vào Thùng rác.`
          : `Đã chuyển ${ids.length} bài viết vào Thùng rác.`
      );
      setTrashTargets(null);
      startTransition(() => { router.refresh(); });
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể chuyển bài viết vào Thùng rác.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRestoreFromTrash = (article: NewsArticle) => {
    setArticles((prev) =>
      prev.map((a) => (a.id === article.id ? { ...a, in_trash: false, deleted_at: undefined } : a))
    );
    showToast(`Đã khôi phục bài viết "${article.title}" thành công!`);
  };

  const handleBatchUpdatePublished = async (published: boolean) => {
    if (selectedIds.length === 0) return;
    if(!capabilities.edit) return showToast('Bạn không có quyền cập nhật bài viết.');
    try {
      const res = await setNewsPublishedAction(workspaceLocale, selectedIds, published);
      if (!res.ok) {
        throw new Error(res.error);
      }
      showToast(`Đã chuyển ${selectedIds.length} bài viết sang ${published?'Đã xuất bản':'Bản nháp'}!`);
      setSelectedIds([]);
      startTransition(() => { router.refresh(); });
    } catch(error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể cập nhật trạng thái bài viết.'));
    }
  };

  const [loadingContentId, setLoadingContentId] = useState<string | null>(null);
  const loadedDetailIdsRef = React.useRef<Set<string>>(new Set());
  const editRequestSeqRef = React.useRef(0);

  const ensureArticleContent = async (article: NewsArticle): Promise<NewsArticle> => {
    if (loadedDetailIdsRef.current.has(article.id)) return article;
    try {
      const detailFields = await getNewsDetailFieldsAction(article.id);
      if (!detailFields) return article;
      const updated: NewsArticle = { ...article, ...detailFields };
      loadedDetailIdsRef.current.add(article.id);
      setArticles((prev) => prev.map((a) => (a.id === article.id ? updated : a)));
      return updated;
    } catch {
      showToast('Không thể tải nội dung chi tiết bài viết.', 'error');
      return article;
    }
  };

  // Form Handlers
  const handleOpenCreateForm = () => {
    editRequestSeqRef.current += 1;
    setEditingArticle(null);
    setViewMode('form');
  };

  const handleOpenEditForm = async (article: NewsArticle) => {
    const seq = ++editRequestSeqRef.current;
    setLoadingContentId(article.id);
    try {
      const full = await ensureArticleContent(article);
      if (editRequestSeqRef.current !== seq) return;
      setEditingArticle(full);
      setViewMode('form');
    } finally {
      if (editRequestSeqRef.current === seq) {
        setLoadingContentId(null);
      }
    }
  };

  const handleCancelForm = () => {
    editRequestSeqRef.current += 1;
    setLoadingContentId(null);
    setViewMode('list');
    setEditingArticle(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenPreview = async (article: NewsArticle) => {
    setLoadingContentId(article.id);
    try {
      const full = await ensureArticleContent(article);
      setPreviewArticle(full);
    } finally {
      setLoadingContentId(null);
    }
  };

  const handleSaveArticleFromForm = async (formData: Partial<NewsArticle>) => {
    try {
      const res = await saveNewsAction(workspaceLocale, editingArticle?.id ?? null, {
        title: formData.title ?? '',
        alias: formData.alias ?? '',
        other_languages1: formData.other_languages1 ?? '',
        categoryId: formData.category_id,
        summary: formData.summary ?? '',
        content: formData.content ?? '',
        image: formData.image ?? '',
        video: formData.video ?? '',
        fileUpload: formData.file_upload ?? '',
        tags: (formData.tags ?? []).map((t) => t.trim()).filter(Boolean),
        relatedNewsIds: (formData.news_related ?? []).map(Number).filter((n) => Number.isInteger(n) && n > 0),
        relatedProductIds: (formData.products_related ?? []).map(Number).filter((n) => Number.isInteger(n) && n > 0),
        startTime: formData.start_time?.trim() || new Date().toISOString(),
        endTime: formData.end_time ?? '',
        published: formData.published ?? false,
        isHot: formData.is_hot ?? false,
        showInHomepage: formData.show_in_homepage ?? false,
        ordering: formData.ordering ?? 0,
        seoTitle: formData.seo_title ?? '',
        seoKeyword: formData.seo_keyword ?? '',
        seoDescription: formData.seo_description ?? '',
        tawkTo: formData.tawk_to ?? '',
        title_en: formData.title_en ?? '',
        alias_en: formData.alias_en ?? '',
        summary_en: formData.summary_en ?? '',
        content_en: formData.content_en ?? '',
        seo_title_en: formData.seo_title_en ?? '',
        seo_keyword_en: formData.seo_keyword_en ?? '',
        seo_description_en: formData.seo_description_en ?? '',
      });
      if (!res.ok) {
        throw new Error(res.error);
      }
      const savedId = res.id;
      const nowIso = new Date().toISOString();
      const updatedArticle: NewsArticle = {
        ...(editingArticle ?? {
          id: savedId,
          title: '',
          alias: '',
          other_languages1: '',
          category_id: '',
          summary: '',
          content: '',
          image: '',
          video: '',
          file_upload: '',
          tags: [],
          news_related: [],
          products_related: [],
          start_time: nowIso,
          end_time: '',
          published: false,
          is_hot: false,
          is_new: true,
          show_in_homepage: false,
          ordering: 1,
          seo_title: '',
          seo_keyword: '',
          seo_description: '',
          tawk_to: '',
          created_time: nowIso,
          updated_time: nowIso,
          author: { name: 'Quản trị viên' },
        }),
        ...formData,
        id: savedId,
        published: formData.published ?? false,
        updated_time: nowIso,
      };
      setEditingArticle(updatedArticle);
      setArticles((prev) => {
        const exists = prev.some((a) => a.id === savedId);
        return exists
          ? prev.map((a) => (a.id === savedId ? { ...a, ...updatedArticle } : a))
          : [updatedArticle, ...prev];
      });
      const scheduledForFuture = isNewsScheduled(updatedArticle.published, updatedArticle.start_time);
      showToast(
        scheduledForFuture
          ? `Đã hẹn giờ xuất bản bài viết vào lúc ${formatVietnamScheduleLabel(updatedArticle.start_time)}!`
          : formData.published
          ? editingArticle
            ? 'Đã lưu và xuất bản bài viết thành công!'
            : 'Đã tạo và xuất bản bài viết mới thành công!'
          : editingArticle
          ? 'Đã lưu bản nháp bài viết thành công!'
          : 'Đã tạo bản nháp bài viết mới thành công!'
      );
      startTransition(() => { router.refresh(); });
    } catch(error) {
      const sanitized = sanitizeCmsErrorMessage(error, 'Không thể lưu bài viết. Vui lòng kiểm tra lại thông tin.');
      showToast(sanitized, 'error');
      throw new Error(sanitized);
    }
  };

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const getCategoryName = (catId: string) => {
    return categoryNameById.get(catId) ?? 'Khác';
  };

  const getRowPadding = () => 'p-3';

  return (
    <div className="space-y-6 relative">

      {viewMode === 'form' ? (
        <NewsFormView
          articleToEdit={editingArticle}
          categories={categories}
          relatedArticles={articles}
          relatedProducts={data?.relatedProducts ?? []}
          mediaImages={data?.mediaImages ?? []}
          placementCounts={{
            featured: orderedFeaturedIds.filter((id) => id !== editingArticle?.id).length,
            homepage: orderedFeaturedIds.filter((id) => id !== editingArticle?.id).slice(0, 4).length,
          }}
          locale={workspaceLocale}
          onSave={handleSaveArticleFromForm}
          onCancel={handleCancelForm}
          onMessage={showToast}
          onOpenFeaturedModal={() => {
            setQuickPinArticleId(editingArticle?.id ?? null);
            setIsFeaturedModalOpen(true);
          }}
        />
      ) : viewMode === 'categories' ? (
        <NewsCategoryManager categories={categories} onChange={(next) => {
          setCategories(next);
        }} onMessage={showToast} />
      ) : (
        <>
          {/* HEADER BAR */}
          <CmsPageHeader
            icon={<Newspaper />}
            title={dict.modules.news.title}
            description={dict.modules.news.description}
            meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{articles.filter((article) => !article.in_trash).length} {dict.modules.news.itemUnit}</span>}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuickPinArticleId(null);
                    setIsFeaturedModalOpen(true);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ListOrdered className="h-4 w-4 text-orange-600" />
                  <span>
                    Quản lý Thứ tự &amp; Nổi bật ({orderedFeaturedIds.length}/{FEATURED_CONTENT_LIMITS.news})
                  </span>
                </button>
                {capabilities.create && (
                  <CmsButton onClick={handleOpenCreateForm} variant="primary" size="sm" leadingIcon={<Plus />}>
                    {dict.modules.news.createButton}
                  </CmsButton>
                )}
              </div>
            }
          />

          {/* SEARCH & FILTERS TOOLBAR */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-4 relative flex items-center">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  placeholder={dict.modules.news.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none"
                >
                  <option value="ALL">{dict.modules.news.allCategories}</option>
                  {categoryTree.map((c) => (
                    <option key={c.id} value={c.id}>
                      {'— '.repeat(c.depth)}
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none"
                >
                  <option value="ALL">-- Tất cả trạng thái --</option>
                  <option value="draft">{dict.modules.news.draftStatus}</option>
                  <option value="scheduled">Hẹn giờ xuất bản</option>
                  <option value="published">{dict.modules.news.publishedStatus}</option>
                </select>
              </div>
              <div className="flex justify-end md:col-span-2"><button type="button" disabled={!searchQuery && selectedCategory === 'ALL' && statusFilter === 'ALL'} onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setStatusFilter('ALL'); setCurrentPage(1); }} className="flex h-9 w-24 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-800"><RotateCcw className="h-3.5 w-3.5" />{dict.common.reset}</button></div>
            </div>

            {/* Category Spotlight Preview Banner (matches public /news Method A) */}
            {selectedCategory !== 'ALL' && (() => {
              const catObj = categories.find((c) => c.id === selectedCategory);
              const isSelectedCatShareholder =
                shareholderCategoryIds.has(selectedCategory) ||
                (catObj ? isShareholderCategory(catObj.alias, catObj.name) : false);
              const publishedInCat = scopeFilteredArticles.filter(
                (a) =>
                  a.published &&
                  (selectedCategoryScopeIds
                    ? selectedCategoryScopeIds.has(a.category_id)
                    : a.category_id === selectedCategory)
              );
              return (
                <CategorySpotlightNotice
                  categoryName={catObj?.name ?? getCategoryName(selectedCategory)}
                  isShareholder={isSelectedCatShareholder}
                  publishedArticles={publishedInCat}
                  featuredRankById={featuredRankById}
                  canEdit={capabilities.edit}
                  onOpenFeaturedModal={(targetId) => {
                    setQuickPinArticleId(targetId ?? null);
                    setIsFeaturedModalOpen(true);
                  }}
                />
              );
            })()}

            {/* BULK ACTIONS BAR */}
            <CmsBulkActionBar
              selectedCount={selectedIds.length}
              itemLabel="bài viết"
              onClear={() => setSelectedIds([])}
              actions={[
                { label: 'Xuất bản', onClick: () => handleBatchUpdatePublished(true), icon: Check, variant: 'primary' },
                { label: 'Chuyển về nháp', onClick: () => handleBatchUpdatePublished(false), icon: Edit },
                { label: 'Xóa', onClick: handleBatchDelete, icon: Trash2, variant: 'danger' },
              ]}
            />
          </div>

          {/* DATA TABLE */}
          <CmsDataGridFrame
            ariaLabel={workspaceLocale === 'en' ? 'News articles list' : 'Danh sách bài viết tin tức'}
            isLoading={isPending}
            loadingMode={articles.length === 0 ? 'skeleton' : 'overlay'}
            skeletonColumns={10}
            skeletonRows={5}
            loadingText={dict.common.updatingList}
            footer={
              <CmsPagination
                currentPage={currentPage}
                pageSize={pageSize}
                totalCount={filteredArticles.length}
                itemLabel="bài viết"
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            }
          >
            <table className="cms-data-table text-left w-full">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="p-3 w-10 text-center">
                    <CmsSelectionCheckbox
                      checked={filteredArticles.length > 0 && selectedIds.length === filteredArticles.length}
                      indeterminate={selectedIds.length > 0 && selectedIds.length < filteredArticles.length}
                      onChange={handleToggleSelectAll}
                      label={dict.common.selectAll}
                    />
                  </th>
                  <th className="p-3">Bài viết Tin tức</th>
                  <th className="p-3 hidden md:table-cell">Chuyên mục & Thời gian</th>
                  <th className="p-3 w-36 hidden sm:table-cell">Trạng thái</th>
                  <th className="p-3 w-36 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {isPending && articles.length === 0 ? (
                  <CmsTableSkeletonRows columns={5} rows={5} />
                ) : filteredArticles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-400">
                      <Newspaper className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="font-semibold">{dict.modules.news.emptyText}</p>
                    </td>
                  </tr>
                ) : (
                  paginatedArticles.map((art) => {
                    const isSelected = selectedIds.includes(art.id);
                    const hasEn = Boolean(art.title_en && art.title_en.trim());
                    return (
                      <tr
                        key={art.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-3 text-center align-middle">
                          <CmsSelectionCheckbox checked={isSelected} onChange={() => handleToggleSelectRow(art.id)} label={`Chọn bài viết ${art.title}`} />
                        </td>

                        {/* Col 1: Stacked Title (No thumbnail image) + Meta / Featured / Slug */}
                        <td className="p-3 align-middle">
                          <div className="min-w-0 max-w-[280px] xl:max-w-[380px] space-y-1">
                            <button
                              type="button"
                              onClick={() => void handleOpenEditForm(art)}
                              className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer text-left line-clamp-2 leading-snug block"
                            >
                              {art.title}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                              <span className="font-mono text-slate-400 truncate max-w-[160px] xl:max-w-[220px]">/{art.alias}</span>
                              {featuredRankById.has(art.id) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuickPinArticleId(art.id);
                                    setIsFeaturedModalOpen(true);
                                  }}
                                  title="Bấm để mở danh sách sắp xếp thứ tự bài viết Nổi bật (#1 → #6)"
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/60 hover:border-orange-400 transition-colors cursor-pointer"
                                >
                                  ★ Nổi bật #{featuredRankById.get(art.id)}
                                  {featuredRankById.get(art.id) === 1
                                    ? ' (Tâm điểm /news)'
                                    : ' (Trang chủ & Ưu tiên)'}
                                </button>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Col 2: Category & Author / Date */}
                        <td className="p-3 align-middle hidden md:table-cell">
                          <div className="min-w-0 max-w-[200px] xl:max-w-[250px] space-y-1">
                            <div>
                              <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px] rounded-md border border-slate-200 dark:border-slate-700 truncate max-w-full">
                                {getCategoryName(art.category_id)}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              <span>{art.author?.name || 'Ban biên tập CIC'}</span>
                              <span className="text-slate-300"> • </span>
                              <span className="font-mono">{(art.start_time || art.created_time || '').slice(0, 10)}</span>
                            </div>
                          </div>
                        </td>

                        {/* Col 3: Status & EN translation state */}
                        <td className="p-3 align-middle whitespace-nowrap hidden sm:table-cell">
                          <div className="space-y-1">
                            <div>
                              {(() => {
                                const scheduled = isNewsScheduled(art.published, art.start_time);
                                if (scheduled) {
                                  return (
                                    <span
                                      title={`Sẽ tự động xuất bản lúc ${formatVietnamScheduleLabel(art.start_time)}`}
                                      className="inline-block px-2.5 py-0.5 text-[11px] font-bold rounded-full border bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900"
                                    >
                                      Hẹn giờ • {formatVietnamScheduleLabel(art.start_time).slice(0, 11)}
                                    </span>
                                  );
                                }
                                return (
                                  <span
                                    className={`inline-block px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${
                                      art.published
                                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                        : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
                                    }`}
                                  >
                                    {art.published ? 'Đã xuất bản' : 'Bản nháp'}
                                  </span>
                                );
                              })()}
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

                        {/* Col 4: Compact Actions (<= 130px) */}
                        <td className="p-3 text-right align-middle whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={!capabilities.edit || !art.published || isShareholderArticle(art)}
                              onClick={() => void handleToggleHot(art.id)}
                              aria-pressed={featuredRankById.has(art.id)}
                              title={
                                isShareholderArticle(art)
                                  ? 'Tài liệu Quan hệ cổ đông hiển thị dạng bảng PDF, không ghim Tin nổi bật'
                                  : !art.published
                                  ? 'Chỉ ghim được bài viết Đã xuất bản'
                                  : featuredRankById.has(art.id)
                                  ? 'Đang ghim Nổi bật — Bấm để bỏ ghim ngay'
                                  : 'Bấm để ghim bài viết lên vị trí Nổi bật'
                              }
                              className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                featuredRankById.has(art.id)
                                  ? 'border-orange-300 bg-orange-50 text-orange-600 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300'
                                  : 'border-slate-200 bg-white text-slate-400 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800'
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${featuredRankById.has(art.id) ? 'fill-current' : ''}`} />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleOpenEditForm(art)}
                              disabled={!capabilities.edit || loadingContentId === art.id}
                              className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 hover:text-orange-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                            >
                              Sửa
                            </button>

                            <CmsIconButton
                              onClick={() => void handleOpenPreview(art)}
                              icon={<Eye className={loadingContentId === art.id ? 'animate-spin' : ''} />}
                              size="sm"
                              aria-label="Xem trước tin tức"
                              title="Xem trước"
                              disabled={loadingContentId === art.id}
                            />

                            {art.in_trash ? (
                              <CmsIconButton
                                onClick={() => handleRestoreFromTrash(art)}
                                icon={<RotateCcw />}
                                size="sm"
                                aria-label="Khôi phục tin tức"
                                title="Khôi phục"
                              />
                            ) : (
                              <CmsIconButton
                                onClick={() => handleMoveToTrash(art)}
                                icon={<Trash2 />}
                                size="sm"
                                variant="danger"
                                aria-label="Chuyển tin tức vào thùng rác"
                                title="Xóa"
                                disabled={!capabilities.delete}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </CmsDataGridFrame>
        </>
      )}

      {/* MODALS & OVERLAYS */}
      <ArticlePreviewModal
        isOpen={Boolean(previewArticle)}
        article={previewArticle}
        categoryName={previewArticle ? getCategoryName(previewArticle.category_id) : undefined}
        relatedArticles={articles}
        relatedProducts={data?.relatedProducts ?? []}
        onClose={() => setPreviewArticle(null)}
      />

      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="bài viết"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.title || `Bài viết #${item.id}`,
          sublabel: item.alias ? `/${item.alias}` : undefined,
        }))}
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsFeaturedOrderModal
        open={isFeaturedModalOpen}
        title="Quản lý & Sắp xếp Tin tức Nổi bật"
        description="Ghim tối đa 6 bài Nổi bật (#1 → #6): #1 làm Tin Tâm điểm cố định đầu trang /news, #2–#6 ưu tiên đầu lưới tin khi lọc bên dưới. Cả 6 bài đều hiển thị trên Trang chủ (2 slide × 3 bài) và thanh Hot News. Cột phải 'Tin mới nhất' luôn tự lấy 3 bài mới nhất toàn hệ thống (loại trừ tài liệu Quan hệ cổ đông)."
        maxSlots={FEATURED_CONTENT_LIMITS.news}
        slotLabels={NEWS_SPOTLIGHT_SLOT_LABELS}
        items={
          isFeaturedModalOpen
            ? scopeFilteredArticles
                .filter((a) => !isShareholderArticle(a))
                .map((a) => ({
                  id: a.id,
                  title: a.title,
                  subtitle: `/${a.alias}`,
                  badge: getCategoryName(a.category_id),
                  published: a.published,
                }))
            : []
        }
        initialPinnedIds={orderedFeaturedIds}
        initialNonFeaturedIds={orderedNonFeaturedIds}
        nonFeaturedDescription="Kéo thả hoặc bấm Đầu / ↑ ↓ để sắp xếp nhóm Thường (lưới tin bên dưới trên /news)."
        quickPinItemId={quickPinArticleId}
        isSaving={isSavingFeatured}
        onClose={() => {
          setIsFeaturedModalOpen(false);
          setQuickPinArticleId(null);
        }}
        onSaveAll={handleSaveAllOrder}
      />
    </div>
  );
};
